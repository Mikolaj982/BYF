import React, { useMemo, useState } from 'react';
import { Button, Stack } from '@mui/material';
import { Bet, FootballMatch } from '../../types/betting.types';
import { getPlayedMatches } from '../../utils/bettingUtils';
import PlayedMatchCard from '../PlayedMatchCard/PlayedMatchCard';
import EmptyState from '../../../../shared/components/EmptyState/EmptyState';

type PlayedMatchesProps = {
    matches: FootballMatch[];
    bets: Bet[];
    lobbyCreatedAt: string | null;
    currentUserId?: string;
};

const PAGE_SIZE = 10;

const PlayedMatches: React.FC<PlayedMatchesProps> = ({ matches, bets, lobbyCreatedAt, currentUserId }) => {
    const [visible, setVisible] = useState<number>(PAGE_SIZE);
    const played = useMemo(
        () => getPlayedMatches(matches, bets, lobbyCreatedAt),
        [matches, bets, lobbyCreatedAt],
    );

    if (!played.length) return <EmptyState message='No results yet.' />;

    return (
        <Stack gap={1.2}>
            {played.slice(0, visible).map((match) => (
                <PlayedMatchCard
                    key={match.id}
                    match={match}
                    bets={bets.filter((bet) => bet.footballMatchId === match.id)}
                    currentUserId={currentUserId}
                />
            ))}
            {visible < played.length && (
                <Button variant='outlined' onClick={() => setVisible((n) => n + PAGE_SIZE)}>
                    Show more
                </Button>
            )}
        </Stack>
    );
};

export default PlayedMatches;
