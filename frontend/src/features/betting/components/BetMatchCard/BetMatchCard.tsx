import React, { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Button, Chip, Paper, Stack, TextField, Typography } from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { Bet, FootballMatch } from '../../types/betting.types';
import { betSchema, BetFormData } from '../../schemas/betSchema';
import { useUpsertBet } from '../../hooks/useUpsertBet';
import { formatKickoff, isBettingOpen } from '../../utils/bettingUtils';
import TeamLabel from '../TeamLabel/TeamLabel';

type BetMatchCardProps = {
    match: FootballMatch;
    lobbyId: string;
    ownBet?: Bet;
    otherBets: Bet[];
    canBet: boolean;
};

const toFormValues = (bet?: Bet): BetFormData => ({
    homeGoals: bet?.homeGoals as number,
    awayGoals: bet?.awayGoals as number,
});

const BetMatchCard: React.FC<BetMatchCardProps> = ({ match, lobbyId, ownBet, otherBets, canBet }) => {
    const { mutate: saveBet, isPending } = useUpsertBet();
    const { handleSubmit, control, reset, formState: { isDirty } } = useForm<BetFormData>({
        defaultValues: toFormValues(ownBet),
        resolver: yupResolver(betSchema),
    });

    useEffect(() => {
        reset(toFormValues(ownBet));
    }, [ownBet, reset]);

    const isOpen = isBettingOpen(match);
    const isDisabled = !canBet || !isOpen || isPending;

    const onSubmit = (data: BetFormData) => {
        saveBet({
            lobbyId,
            footballMatchId: match.id,
            homeGoals: data.homeGoals,
            awayGoals: data.awayGoals,
        });
    };

    const goalsInput = (name: keyof BetFormData, label: string) => (
        <Controller
            name={name}
            control={control}
            render={({ field, fieldState }) => (
                <TextField
                    {...field}
                    value={field.value ?? ''}
                    onChange={(e) => field.onChange(e.target.value)}
                    onFocus={(e) => e.target.select()}
                    type='number'
                    size='small'
                    disabled={isDisabled}
                    error={!!fieldState.error}
                    inputProps={{ min: 0, max: 99, 'aria-label': label, style: { textAlign: 'center' } }}
                    sx={{ width: 56 }}
                />
            )}
        />
    );

    return (
        <Paper variant='outlined' sx={{ p: 2 }}>
            <Stack gap={1.5}>
                <Typography variant='body2' color='text.secondary' fontSize={12}>
                    {formatKickoff(match.kickoffAt)}
                </Typography>
                <Stack
                    component='form'
                    direction='row'
                    alignItems='center'
                    gap={1.5}
                    onSubmit={handleSubmit(onSubmit)}
                >
                    <TeamLabel team={match.homeTeam} align='right' />
                    {goalsInput('homeGoals', `${match.homeTeam.name} goals`)}
                    <Typography color='text.secondary'>:</Typography>
                    {goalsInput('awayGoals', `${match.awayTeam.name} goals`)}
                    <TeamLabel team={match.awayTeam} align='left' />
                    {isOpen ? (
                        <Button
                            type='submit'
                            variant={ownBet ? 'outlined' : 'contained'}
                            size='small'
                            disabled={isDisabled || !isDirty}
                            sx={{ minWidth: 72 }}
                        >
                            {ownBet ? 'Update' : 'Bet'}
                        </Button>
                    ) : (
                        <LockOutlinedIcon color='disabled' titleAccess='Betting closed' sx={{ minWidth: 72 }} />
                    )}
                </Stack>
                {!canBet && (
                    <Typography variant='body2' fontSize={12} color='text.secondary'>
                        Join the lobby to place bets.
                    </Typography>
                )}
                {otherBets.length > 0 && (
                    <Stack direction='row' flexWrap='wrap' gap={0.5}>
                        {otherBets.map((bet) => (
                            <Chip
                                key={bet.id}
                                size='small'
                                label={`${bet.username} ${bet.homeGoals}:${bet.awayGoals}`}
                                sx={{ borderRadius: '6px', backgroundColor: '#2a2a2a' }}
                            />
                        ))}
                    </Stack>
                )}
            </Stack>
        </Paper>
    );
};

export default BetMatchCard;
