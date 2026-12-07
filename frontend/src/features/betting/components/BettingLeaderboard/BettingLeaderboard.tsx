import React from 'react';
import Leaderboard from '../../../../shared/components/Leaderboard/Leaderboard';
import { Lobby } from '../../../lobbies/types/lobby.types';
import { useBettingLeaderboard } from '../../hooks/useBettingLeaderboard';

type BettingLeaderboardProps = {
    lobbyData: Lobby;
};

const BettingLeaderboard: React.FC<BettingLeaderboardProps> = ({ lobbyData }) => {
    const { leaderboard, loadingLeaderboard, errorLeaderboard } = useBettingLeaderboard(lobbyData.id);

    return (
        <Leaderboard
            title={lobbyData.gameType}
            entries={leaderboard}
            isLoading={loadingLeaderboard}
            error={errorLeaderboard}
        />
    );
};

export default BettingLeaderboard;
