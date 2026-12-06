import React, { useState } from 'react';
import { Button, Dialog, DialogContent, Paper, Stack, Typography } from '@mui/material';
import { useNavigate, } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Lobby } from '../../types/lobby.types';
import { useIsLobbyMember } from '../../hooks/useIsLobbyMember';
import { useJoinLobby } from '../../../../shared/hooks/useJoinLobby';
import LobbyLeaderboard from '../LobbyLeaderboard/LobbyLeaderboard';
import { useCompetitions } from '../../../betting/hooks/useCompetitions';

type LobbyCardProps = {
    lobbyData: Lobby;
    lobbyMembersCount: number;
    lobbiesIds: string[];
};

const LobbyCard: React.FC<LobbyCardProps> = (
    {
        lobbyData,
        lobbyMembersCount,
        lobbiesIds
    }
) => {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const isLobbyMember = useIsLobbyMember(lobbyData.id);
    const { mutate: joinLobby } = useJoinLobby();
    const [open, setOpen] = useState<boolean>(false);
    const { competitions } = useCompetitions();
    const competitionName = competitions.find(c => c.code === lobbyData.competitionCode)?.name ?? lobbyData.competitionCode;

    const handleJoinLobby = (lobbyId: string) => {
        joinLobby(lobbyId, {
            onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: ['lobby_members', lobbyId] });
                queryClient.invalidateQueries({ queryKey: ['lobbies_members_count', lobbiesIds] });
            }
        });
    };

    const handleSelectLobby = (id: string) => {
        navigate(`/dashboard/group/${lobbyData.groupId}/lobby/${id}`)
    };

    return (
        <Paper
            variant='outlined'
            sx={{ p: 2, width: { xs: '100%', md: 'auto' } }}>
            <Stack>
                <Typography>
                    {lobbyData.gameType}
                </Typography>
                {lobbyData.mode === 'betting' && (
                    <Typography color='primary' fontSize={12}>
                        Betting · {competitionName}
                    </Typography>
                )}
                <Typography color='text.secondary'>
                    {lobbyMembersCount} members
                </Typography>
                <Stack
                    direction='row'
                    spacing={{ xs: 1, md: 2 }}
                    paddingTop={2}
                    justifyContent='space-between'
                    sx={{
                        '& .MuiButton-root': {
                            width: { xs: 'stretch', md: 80 },
                            minWidth: { xs: 'fit-content', md: 80 },
                            height: '30px',
                            fontSize: 10,
                            padding: '2px 6px',
                        },
                    }}
                >
                    <Button
                        onClick={() => handleJoinLobby(lobbyData.id)}
                        color={isLobbyMember ? 'success' : 'primary'}
                        variant={isLobbyMember ? 'contained' : 'outlined'}
                        disabled={isLobbyMember}
                    >
                        {isLobbyMember ? 'JOINED' : 'JOIN'}
                    </Button>
                    <Button
                        onClick={() => handleSelectLobby(lobbyData.id)}
                        color='primary'
                        variant='outlined'
                    >
                        ENTER LOBBY
                    </Button>
                    <Button
                        onClick={() => setOpen(true)}
                        color='primary'
                        variant='outlined'
                    >
                        RESULTS
                    </Button>
                    <Dialog
                        open={open}
                        onClose={() => setOpen(false)}
                        PaperProps={{
                            sx: {
                                m: 0,
                                p: 0,
                                width: '90%'
                            }
                        }}
                    >
                        <DialogContent sx={{ p: '0 !important' }}>
                            <LobbyLeaderboard lobbyData={lobbyData} />
                        </DialogContent>
                    </Dialog>
                </Stack>
            </Stack>
        </Paper>
    )
};

export default LobbyCard;
