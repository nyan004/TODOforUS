const { REST, Routes } = require('discord.js');
const dotenv = require('dotenv');

dotenv.config();

const commands = [
    {
        name: 'todo',
        description: '새로운 할 일을 등록합니다.',
        options: [
            {
                name: '할일',
                type: 3, // String
                description: '수행할 작업 내용을 입력하세요.',
                required: true,
            },
            {
                name: '시간',
                type: 3, // String
                description: '완료할 시간 (예: 1h 30m, 50m, 2h)',
                required: false,
            },
        ],
    },
    {
        name: 'status',
        description: '현재 진행 중인 할 일의 남은 시간을 확인합니다.',
    },
    {
        name: 'giveup',
        description: '현재 진행 중인 할 일을 포기합니다.',
    },
    {
        name: 'advice',
        description: '선택한 캐릭터에게 고민을 말하고 조언을 구합니다.',
        options: [
            {
                name: '캐릭터',
                type: 3, // String
                description: '조언을 구할 캐릭터를 선택하세요.',
                required: true,
                choices: [
                    { name: '에스텔 브라이트', value: 'estelle_bright' },
                    { name: '게오르그 와이스만', value: 'georg_weissmann' },
                    { name: '린 슈바르처', value: 'rean_schwarzer' },
                    { name: '우타네 우타', value: 'utane_uta_defoko' }
                ]
            },
            {
                name: 'content', // [수정] '고민내용' -> 'content' (영문)
                type: 3, // String
                description: '캐릭터에게 말할 고민을 입력하세요.',
                required: true,
            }
        ]
    }
];

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
    try {
        console.log('(/) 슬래시 명령어를 등록하기 시작합니다.');
        await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commands },
        );
        console.log('(/) 슬래시 명령어가 성공적으로 등록되었습니다.');
    } catch (error) {
        console.error(error);
    }
})();