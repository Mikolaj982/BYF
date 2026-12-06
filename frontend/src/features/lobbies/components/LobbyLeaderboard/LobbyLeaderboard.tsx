import React from 'react';
import Leaderboard from '../../../../shared/components/Leaderboard/Leaderboard';
import { Lobby } from '../../types/lobby.types';
import { useLobbyLeaderboard } from '../../hooks/useLobbyLeaderboard';
import BettingLeaderboard from '../../../betting/components/BettingLeaderboard/BettingLeaderboard';

type LobbyLeaderboardProps = {
    lobbyData: Lobby,
};

const CustomLobbyLeaderboard: React.FC<LobbyLeaderboardProps> = ({ lobbyData }) => {
    const { leaderboard, loadingLeaderboard, errorLeaderboard } = useLobbyLeaderboard(lobbyData.id);

    return (
        <Leaderboard
            title={lobbyData.gameType}
            entries={leaderboard}
            isLoading={loadingLeaderboard}
            error={errorLeaderboard}
        />
    )
};

const LobbyLeaderboard: React.FC<LobbyLeaderboardProps> = ({ lobbyData }) =>
    lobbyData.mode === 'betting'
        ? <BettingLeaderboard lobbyData={lobbyData} />
        : <CustomLobbyLeaderboard lobbyData={lobbyData} />;

export default LobbyLeaderboard;
