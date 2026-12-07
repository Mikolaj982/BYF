import { podiumConfig, PodiumEntry, WithScore } from "../../constants/podiumConfig";

export const getMedal = (place: number): PodiumEntry => {
    return podiumConfig[place] ?? null;
};

const compareDesc = (a: WithScore, b: WithScore): number =>
    (b.score - a.score) || ((b.tiebreaker ?? 0) - (a.tiebreaker ?? 0));

export const sortByRank = <T extends WithScore>(players: T[]): T[] => [...players].sort(compareDesc);

// Dense ranking: equal score (and equal tiebreaker) share the place, next player gets place + 1.
export const assignPlaces = <T extends WithScore>(players: T[]): (T & { place: number })[] => {
    return sortByRank(players)
        .reduce<(T & { place: number })[]>((acc, player, index, arr) => {
            const place = index === 0
                ? 1 : compareDesc(arr[index], arr[index - 1]) === 0
                    ? acc[index - 1].place : acc[index - 1].place + 1;

            acc.push({ ...player, place });
            return acc;
        }, []);
};
