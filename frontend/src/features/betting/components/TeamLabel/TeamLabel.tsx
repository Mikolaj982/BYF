import React from 'react';
import { Avatar, Stack, Typography } from '@mui/material';
import { Team } from '../../types/betting.types';

type TeamLabelProps = {
    team: Team;
    align?: 'left' | 'right';
};

const TeamLabel: React.FC<TeamLabelProps> = ({ team, align = 'left' }) => (
    <Stack
        direction={align === 'left' ? 'row' : 'row-reverse'}
        alignItems='center'
        gap={1}
        flex={1}
        minWidth={0}
    >
        <Avatar
            src={team.crest ?? undefined}
            alt={team.name}
            variant='rounded'
            sx={{ width: 24, height: 24, bgcolor: 'transparent' }}
        />
        <Typography
            fontSize={14}
            noWrap
            textAlign={align}
            title={team.name}
        >
            {team.shortName ?? team.name}
        </Typography>
    </Stack>
);

export default TeamLabel;
