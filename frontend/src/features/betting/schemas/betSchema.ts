import * as Yup from 'yup';
import { MESSAGES } from '../../../utils/messages';

const goals = Yup
    .number()
    .transform((value, original) => original === '' ? undefined : value)
    .typeError(MESSAGES.ERROR.INVALID_GOALS)
    .integer(MESSAGES.ERROR.INVALID_GOALS)
    .min(0, MESSAGES.ERROR.INVALID_GOALS)
    .max(99, MESSAGES.ERROR.INVALID_GOALS)
    .required(MESSAGES.ERROR.INVALID_GOALS);

export const betSchema = Yup.object({
    homeGoals: goals,
    awayGoals: goals,
});

export type BetFormData = Yup.InferType<typeof betSchema>;
