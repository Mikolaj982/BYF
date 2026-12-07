import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { MESSAGES } from '../../../../utils/messages';
import { yupResolver } from '@hookform/resolvers/yup';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Button, Dialog, DialogTitle, TextField, DialogContent, DialogActions, Box, ToggleButton, ToggleButtonGroup, MenuItem, Typography } from '@mui/material';
import { createLobby, CreateLobbyData } from '../../services/createLobby';
import { createLobbySchema } from '../../../../utils/createLobbySchema';
import { UserGroup } from '../../../groups/types/group.types';
import { useAuth } from '../../../auth/hooks/useAuth';
import { useQueryClient } from '@tanstack/react-query';
import { getErrorMessage } from '../../../../utils/errorUtils/getErrorMessage';
import { LobbyMode } from '../../types/lobby.types';
import { useCompetitions } from '../../../betting/hooks/useCompetitions';

type CreateLobbyFormData = {
    gameType: string;
    mode: LobbyMode;
    competitionCode?: string;
};

type CreateLobbyFormProps = {
    groupData: UserGroup;
    trigger?: React.ReactNode;
    onIconMenuClose?: () => void;
};

const CreateLobbyForm: React.FC<CreateLobbyFormProps> = (
    {
        groupData,
        trigger,
        onIconMenuClose
    }
) => {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const { id: groupId } = groupData;
    const lobby: CreateLobbyFormData = { gameType: '', mode: 'custom', competitionCode: '' };
    const { handleSubmit, control, formState: { errors }, reset } = useForm({
        defaultValues: lobby,
        resolver: yupResolver<CreateLobbyFormData>(createLobbySchema),
    });
    const [open, setOpen] = useState<boolean>(false);
    const mode = useWatch({ control, name: 'mode' });
    const { competitions, loadingCompetitions } = useCompetitions();

    const submitLobbyData = async (lobby: CreateLobbyFormData) => {
        const createLobbyFormDataPlusGroupId: CreateLobbyData = {
            gameType: lobby.gameType,
            mode: lobby.mode,
            competitionCode: lobby.mode === 'betting' ? lobby.competitionCode ?? null : null,
            owner: user!.id,
            groupId: groupId,
        };

        try {
            await createLobby(createLobbyFormDataPlusGroupId);
            queryClient.invalidateQueries({ queryKey: ['lobbies', groupId] })
            toast.success(MESSAGES.SUCCESS.CREATED_LOBBY, { toastId: 'create-lobby-success' });
            setOpen(false);
            reset();
        } catch (error: unknown) {
            toast.error(getErrorMessage(error), { toastId: 'create-lobby-error' });
        };
    };

    return (
        <>
            {trigger
                ? <Box component='span' onClick={() => setOpen(true)}>
                    {trigger}
                </Box>
                : <Button onClick={() => setOpen(true)} variant='outlined'>
                    create lobby
                </Button>
            }
            <Dialog
                open={open}
                PaperProps={{
                    sx: { width: 400, maxWidth: 400 }
                }}
            >
                <DialogTitle>
                    Create lobby
                </DialogTitle>
                <DialogContent>
                    <Controller
                        name='mode'
                        control={control}
                        render={({ field }) => (
                            <ToggleButtonGroup
                                exclusive
                                fullWidth
                                size='small'
                                color='primary'
                                value={field.value}
                                onChange={(_, value: LobbyMode | null) => value && field.onChange(value)}
                                aria-label='lobby mode'
                            >
                                <ToggleButton value='custom'>Custom</ToggleButton>
                                <ToggleButton value='betting'>Football betting</ToggleButton>
                            </ToggleButtonGroup>
                        )}
                    />
                    <Typography variant='body2' color='text.secondary' fontSize={12}>
                        {mode === 'betting'
                            ? 'Bet on real football matches: 3 pts for exact score, 1 pt for the winner, goal difference breaks ties.'
                            : 'Add your own matches and scores for any game you agree on.'}
                    </Typography>
                    {mode === 'betting' && (
                        <Controller
                            name='competitionCode'
                            control={control}
                            render={({ field }) => (
                                <TextField
                                    {...field}
                                    select
                                    label='competition'
                                    disabled={loadingCompetitions}
                                    error={!!errors.competitionCode}
                                    helperText={errors.competitionCode?.message}
                                >
                                    {competitions.map((competition) => (
                                        <MenuItem key={competition.code} value={competition.code}>
                                            {competition.name}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            )}
                        />
                    )}
                    <Controller
                        name='gameType'
                        control={control}
                        render={({ field }) => (
                            <TextField
                                {...field}
                                label='name'
                                error={!!errors.gameType}
                                helperText={errors.gameType?.message}
                            />
                        )}
                    />
                </DialogContent>
                <DialogActions>
                    <Button
                        onClick={() => {
                            setOpen(false);
                            onIconMenuClose?.();
                        }}
                        variant='outlined'
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleSubmit((formData) => {
                            submitLobbyData(formData);
                            onIconMenuClose?.();
                        })}
                        variant='contained'
                    >
                        Submit
                    </Button>
                </DialogActions>
            </Dialog >
        </>
    )
};

export default CreateLobbyForm;