import * as Yup from 'yup';
import { MESSAGES } from './messages';
import { LobbyMode } from '../features/lobbies/types/lobby.types';

export const createLobbySchema = Yup.object({
    gameType: Yup
        .string()
        .min(3, MESSAGES.ERROR.LOBBY_NAME_TOO_SHORT)
        .max(25, MESSAGES.ERROR.LOBBY_NAME_TOO_LONG)
        .required(MESSAGES.ERROR.REQUIRED),
    mode: Yup
        .mixed<LobbyMode>()
        .oneOf(['custom', 'betting'])
        .required(MESSAGES.ERROR.REQUIRED),
    competitionCode: Yup
        .string()
        .when('mode', {
            is: 'betting',
            then: (schema) => schema.required(MESSAGES.ERROR.COMPETITION_REQUIRED),
            otherwise: (schema) => schema.optional(),
        }),
});
