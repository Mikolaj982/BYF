import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import BetMatchCard from "./BetMatchCard";
import { upsertBet } from "../../services/upsertBet";
import { Bet, FootballMatch } from "../../types/betting.types";

jest.mock('../../services/upsertBet', () => ({
    upsertBet: jest.fn().mockResolvedValue('bet-id'),
}));

jest.mock('react-toastify', () => ({
    toast: { success: jest.fn(), error: jest.fn() },
}));

const futureMatch: FootballMatch = {
    id: 'match-1',
    competitionCode: 'CL',
    matchday: 6,
    stage: 'LEAGUE_STAGE',
    homeTeam: { name: 'Real Madrid CF', shortName: 'Real Madrid', crest: null },
    awayTeam: { name: 'FC Bayern München', shortName: 'Bayern', crest: null },
    kickoffAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    status: 'TIMED',
    homeScore: null,
    awayScore: null,
};

const ownBet: Bet = {
    id: 'bet-1',
    userId: 'me',
    username: 'me',
    footballMatchId: 'match-1',
    homeGoals: 2,
    awayGoals: 1,
    points: null,
    goalPenalty: null,
};

const renderCard = (props: Partial<React.ComponentProps<typeof BetMatchCard>> = {}) =>
    render(
        <QueryClientProvider client={new QueryClient()}>
            <BetMatchCard
                match={futureMatch}
                lobbyId='lobby-1'
                otherBets={[]}
                canBet
                {...props}
            />
        </QueryClientProvider>
    );

describe('BetMatchCard', () => {
    beforeEach(() => jest.clearAllMocks());

    it('should save a new bet', async () => {
        renderCard();

        fireEvent.change(screen.getByLabelText('Real Madrid CF goals'), { target: { value: '3' } });
        fireEvent.change(screen.getByLabelText('FC Bayern München goals'), { target: { value: '1' } });
        fireEvent.click(screen.getByRole('button', { name: /^bet$/i }));

        await waitFor(() =>
            expect(upsertBet).toHaveBeenCalledWith({
                lobbyId: 'lobby-1',
                footballMatchId: 'match-1',
                homeGoals: 3,
                awayGoals: 1,
            })
        );
    });

    it('should prefill own bet and enable update only after change', () => {
        renderCard({ ownBet });

        expect(screen.getByLabelText('Real Madrid CF goals')).toHaveValue(2);
        expect(screen.getByRole('button', { name: /update/i })).toBeDisabled();

        fireEvent.change(screen.getByLabelText('Real Madrid CF goals'), { target: { value: '0' } });

        expect(screen.getByRole('button', { name: /update/i })).toBeEnabled();
    });

    it('should not save when a score is missing', async () => {
        renderCard();

        fireEvent.change(screen.getByLabelText('Real Madrid CF goals'), { target: { value: '1' } });
        fireEvent.click(screen.getByRole('button', { name: /^bet$/i }));

        await waitFor(() => expect(upsertBet).not.toHaveBeenCalled());
    });

    it('should lock inputs after kickoff', () => {
        renderCard({ match: { ...futureMatch, kickoffAt: new Date(Date.now() - 60 * 1000).toISOString() } });

        expect(screen.getByLabelText('Real Madrid CF goals')).toBeDisabled();
        expect(screen.queryByRole('button', { name: /bet/i })).not.toBeInTheDocument();
    });

    it('should disable betting for non-members', () => {
        renderCard({ canBet: false });

        expect(screen.getByLabelText('Real Madrid CF goals')).toBeDisabled();
        expect(screen.getByText(/join the lobby/i)).toBeInTheDocument();
    });

    it('should show other players bets', () => {
        renderCard({ otherBets: [{ ...ownBet, id: 'bet-2', userId: 'bob', username: 'bob', homeGoals: 0, awayGoals: 0 }] });

        expect(screen.getByText('bob 0:0')).toBeInTheDocument();
    });
});
