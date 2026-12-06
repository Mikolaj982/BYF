import React, { useMemo, useState } from 'react';
import { Button, Stack, Typography } from '@mui/material';
import { Bet, FootballMatch } from '../../types/betting.types';
import { getUpcomingMatches, groupByRound } from '../../utils/bettingUtils';
import BetMatchCard from '../BetMatchCard/BetMatchCard';
import EmptyState from '../../../../shared/components/EmptyState/EmptyState';

type UpcomingMatchesProps = {
    lobbyId: string;
    matches: FootballMatch[];
    bets: Bet[];
    currentUserId?: string;
    canBet: boolean;
};

const ROUNDS_STEP = 2;

const UpcomingMatches: React.FC<UpcomingMatchesProps> = ({ lobbyId, matches, bets, currentUserId, canBet }) => {
    const [visibleRounds, setVisibleRounds] = useState<number>(ROUNDS_STEP);
    const rounds = useMemo(() => groupByRound(getUpcomingMatches(matches)), [matches]);

    if (!rounds.length) return <EmptyState message='No upcoming matches to bet on.' />;

    return (
        <Stack gap={3}>
            {rounds.slice(0, visibleRounds).map((round) => (
                <Stack key={round.key} gap={1.2}>
                    <Typography variant='body2' color='text.secondary' fontWeight={600}>
                        {round.label}
                    </Typography>
                    {round.matches.map((match) => {
                        const matchBets = bets.filter((bet) => bet.footballMatchId === match.id);
                        return (
                            <BetMatchCard
                                key={match.id}
                                match={match}
                                lobbyId={lobbyId}
                                ownBet={matchBets.find((bet) => bet.userId === currentUserId)}
                                otherBets={matchBets.filter((bet) => bet.userId !== currentUserId)}
                                canBet={canBet}
                            />
                        );
                    })}
                </Stack>
            ))}
            {visibleRounds < rounds.length && (
                <Button variant='outlined' onClick={() => setVisibleRounds((n) => n + ROUNDS_STEP)}>
                    Show more
                </Button>
            )}
        </Stack>
    );
};

export default UpcomingMatches;
