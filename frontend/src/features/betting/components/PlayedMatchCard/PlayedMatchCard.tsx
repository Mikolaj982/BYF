import React from 'react';
import { Chip, Divider, Paper, Stack, Typography } from '@mui/material';
import { Bet, FootballMatch } from '../../types/betting.types';
import { formatKickoff, formatScore, isLive, isSettled, isVoid } from '../../utils/bettingUtils';
import TeamLabel from '../TeamLabel/TeamLabel';

type PlayedMatchCardProps = {
    match: FootballMatch;
    bets: Bet[];
    currentUserId?: string;
};

const pointsColor = (points: number | null): string => {
    if (points === 3) return 'success.main';
    if (points === 1) return 'primary.main';
    return 'text.secondary';
};

const statusLabel = (match: FootballMatch): string | null => {
    if (isLive(match)) return 'LIVE';
    if (isVoid(match)) return match.status.toLowerCase();
    if (!isSettled(match)) return 'awaiting result';
    return null;
};

const PlayedMatchCard: React.FC<PlayedMatchCardProps> = ({ match, bets, currentUserId }) => {
    const status = statusLabel(match);
    const sortedBets = [...bets].sort((a, b) =>
        ((b.points ?? -1) - (a.points ?? -1)) || ((b.goalPenalty ?? -99) - (a.goalPenalty ?? -99)));

    return (
        <Paper variant='outlined' sx={{ p: 2 }}>
            <Stack gap={1.5}>
                <Stack direction='row' justifyContent='space-between' alignItems='center'>
                    <Typography variant='body2' color='text.secondary' fontSize={12}>
                        {formatKickoff(match.kickoffAt)}
                    </Typography>
                    {status && (
                        <Chip
                            size='small'
                            label={status}
                            color={isLive(match) ? 'secondary' : 'default'}
                            sx={{ borderRadius: '6px', textTransform: 'uppercase', fontSize: 10 }}
                        />
                    )}
                </Stack>
                <Stack direction='row' alignItems='center' gap={2}>
                    <TeamLabel team={match.homeTeam} align='right' />
                    <Typography fontWeight='bold' minWidth={56} textAlign='center'>
                        {formatScore(match.homeScore, match.awayScore)}
                    </Typography>
                    <TeamLabel team={match.awayTeam} align='left' />
                </Stack>
                {sortedBets.length > 0 ? (
                    <>
                        <Divider />
                        <Stack gap={0.5}>
                            {sortedBets.map((bet) => (
                                <Stack
                                    key={bet.id}
                                    direction='row'
                                    alignItems='center'
                                    gap={2}
                                    fontWeight={bet.userId === currentUserId ? 600 : undefined}
                                >
                                    <Typography fontSize={13} flex={1} fontWeight='inherit' noWrap>
                                        {bet.username}
                                    </Typography>
                                    <Typography fontSize={13} width={40} textAlign='center' fontWeight='inherit'>
                                        {bet.homeGoals}:{bet.awayGoals}
                                    </Typography>
                                    <Typography fontSize={13} width={32} textAlign='right' fontWeight='bold' color={pointsColor(bet.points)}>
                                        {bet.points ?? '–'}
                                    </Typography>
                                    <Typography fontSize={11} width={28} textAlign='right' color='text.secondary' title='Goal difference penalty'>
                                        {bet.goalPenalty ?? ''}
                                    </Typography>
                                </Stack>
                            ))}
                        </Stack>
                    </>
                ) : (
                    <Typography variant='body2' fontSize={12} color='text.secondary'>
                        No bets for this match.
                    </Typography>
                )}
            </Stack>
        </Paper>
    );
};

export default PlayedMatchCard;
