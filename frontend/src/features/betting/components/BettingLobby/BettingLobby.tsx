import React from 'react';
import { Typography } from '@mui/material';
import { Lobby } from '../../../lobbies/types/lobby.types';
import { useAuth } from '../../../auth/hooks/useAuth';
import { useIsLobbyMember } from '../../../lobbies/hooks/useIsLobbyMember';
import { useCompetitionMatches } from '../../hooks/useCompetitionMatches';
import { useLobbyBets } from '../../hooks/useLobbyBets';
import SectionContainer from '../../../../shared/components/SectionContainer/SectionContainer';
import SectionLabel from '../../../../shared/components/SectionLabel/SectionLabel';
import { LoadingState } from '../../../../shared/components/LoadingState/LoadingState';
import { ErrorState } from '../../../../shared/components/ErrorState/ErrorState';
import UpcomingMatches from '../UpcomingMatches/UpcomingMatches';
import PlayedMatches from '../PlayedMatches/PlayedMatches';
import BettingLeaderboard from '../BettingLeaderboard/BettingLeaderboard';

type BettingLobbyProps = {
    lobbyData: Lobby;
};

const BettingLobby: React.FC<BettingLobbyProps> = ({ lobbyData }) => {
    const { user } = useAuth();
    const isLobbyMember = useIsLobbyMember(lobbyData.id);
    const { matches, loadingMatches, errorMatches } = useCompetitionMatches(lobbyData.competitionCode);
    const { bets, loadingBets, errorBets } = useLobbyBets(lobbyData.id);

    const renderContent = (content: React.ReactNode) => {
        if (loadingMatches || loadingBets) return <LoadingState />;
        if (errorMatches || errorBets) return <ErrorState error={errorMatches ?? errorBets} />;
        return content;
    };

    return (
        <>
            <SectionContainer>
                <SectionLabel label='matches to bet' />
                {!loadingMatches && !matches.length && (
                    <Typography variant='body2' color='text.secondary' paddingBottom={2}>
                        Fixtures are being downloaded, refresh in a moment.
                    </Typography>
                )}
                {renderContent(
                    <UpcomingMatches
                        lobbyId={lobbyData.id}
                        matches={matches}
                        bets={bets}
                        currentUserId={user?.id}
                        canBet={isLobbyMember}
                    />
                )}
            </SectionContainer>
            <SectionContainer>
                <SectionLabel label='results' />
                {renderContent(
                    <PlayedMatches
                        matches={matches}
                        bets={bets}
                        lobbyCreatedAt={lobbyData.createdAt}
                        currentUserId={user?.id}
                    />
                )}
            </SectionContainer>
            <SectionContainer>
                <SectionLabel label='leaderboard' />
                <BettingLeaderboard lobbyData={lobbyData} />
            </SectionContainer>
        </>
    );
};

export default BettingLobby;
