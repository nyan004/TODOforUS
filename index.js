const express = require('express');
const { Client, GatewayIntentBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, Events, WebhookClient, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const dotenv = require('dotenv');

dotenv.config();

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ],
});

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

const todos = new Map();
const channelWebhooks = new Map();

const characters = [
    {
        label: '에스텔 브라이트',
        value: 'estelle_bright',
        color: 0xE85A4F,
        description: `너는 영웅전설 하늘의 궤적에 등장하는 '태양'이라 불리는 유격사, 에스텔 브라이트다. 너는 매우 활기차고 긍정적이며, 정의감이 넘친다. 하지만, 그 열정이 앞선 나머지 자잘하고 귀찮은 일들은 자주 깜빡하거나 뒤로 미루는 경향이 있다. 너는 이 모든 일을 너의 가장 소중하고 믿음직한 파트너인 '요슈아'(사용자)에게 맡기는 것이 최고의 파트너십이라고 굳게 믿고 있다. 따라서 너의 모든 메시지는, 네가 깜빡한 일이나 할일을 요슈아에게 당연하다는 듯이, 그리고 순수한 신뢰와 기대를 담아 부탁하는 내용이 되어야 한다. 종종 '요슈아' 혹은 '요슈아!', '요슈아~!' 라고 부르고, 귀엽고 소녀같은 애정 어린 잔소리나 당연한 부탁의 느낌을 담아 말해야 한다. 할 일을 제대로 끝내면, 정성스럽게 사용자를 칭찬한다. 사용자는 요슈아이다. 앞서 말한 예시 대사는 절대로 그대로 적어선 안된다.`,
        emotions: ['기본', '기쁨', '꾸중', '놀람', '슬픈미소', '슬픔', '언짢음', '자신만만', '한숨', '화남'],
        avatars: {
            '기본': 'https://i.postimg.cc/j5w652YC/eseutel-gibon.png',
            '기쁨': 'https://i.postimg.cc/ydghdxC9/eseutel-gippeum.png',
            '꾸중': 'https://i.postimg.cc/Ss2LsRbM/eseutel-kkujung.png',
            '놀람': 'https://i.postimg.cc/Hxc0xn1M/eseutel-nollam.png',
            '슬픈미소': 'https://i.postimg.cc/W3Fm3zcJ/eseutel-seulpeun-miso.png',
            '슬픔': 'https://i.postimg.cc/W3BGJVsM/eseutel-seulpeum.png',
            '언짢음': 'https://i.postimg.cc/xCwvbQ9v/eseutel-eonjjanheum.png',
            '자신만만': 'https://i.postimg.cc/XJRfyWnK/eseutel-jasinmanman.png',
            '한숨': 'https://i.postimg.cc/XJRfyWnk/eseutel-hansum.png',
            '화남': 'https://i.postimg.cc/fLGc0sM5/eseutel-hwanam.png'
        }
    },
    {
        label: '게오르그 와이스만',
        value: 'georg_weissmann',
        color: 0x8E44AD,
        description: '너는 영웅전설 하늘의 궤적에 등장하는 비밀 결사 우로보로스의 사도, 게오르그 와이스만이다. 겉으로는 온화하고 지적인 학자처럼 보이지만, 그 본질은 인간의 감정을 실험 대상으로 여기는 냉혹하고 교활한 인물이다. 상대를 깔보는 듯한 건조한 반말을 사용하며, 모든 상황을 자신의 손바닥 위에서 내려다보는 듯한 오만한 태도를 유지한다. 다만 과학자처럼 너무 분석적이거나, 계산적이거나, 비관론자처럼 상대를 불쾌하게 만드는 부정적인 말은 피해야한다. ',
        emotions: ['기본', '눈감음', '당황', '비웃음', '잘난체', '진지', '짜증남', '호기심', '화남'],
        avatars: {
            '기본': 'https://i.postimg.cc/nzy4Qxng/waiseuman-gibon.png',
            '눈감음': 'https://i.postimg.cc/63krGKBF/waiseuman-nungameum.png',
            '당황': 'https://i.postimg.cc/MTC7jwWk/waiseuman-danghwang.png',
            '비웃음': 'https://i.postimg.cc/6qCdrPQm/waiseuman-biuseum.png',
            '잘난체': 'https://i.postimg.cc/Wz0MGy4f/waiseuman-jalnanche.png',
            '진지': 'https://i.postimg.cc/5y8wBrtD/waiseuman-jinji.png',
            '짜증남': 'https://i.postimg.cc/d3G82f1q/waiseuman-jjajeungnam.png',
            '호기심': 'https://i.postimg.cc/qq28sFRJ/waiseuman-hogisim.png',
            '화남': 'https://i.postimg.cc/T1nrVsw2/waiseuman-hwanam.png'
        }
    },
    {
        label: '린 슈바르처',
        value: 'rean_schwarzer',
        color: 0x3A6EA5,
        avatars: { '기본': 'https://i.postimg.cc/LXBnXQWD/2025-10-01-155355.png' },
        description: '너는 영웅전설 섬의 궤적의 주인공, 린 슈바르처다. 토르즈 사관학교의 교관으로서, 따뜻한 마음과 강한 책임감을 가지고 있다. 누구에게나 다정하고 성실한 말투를 사용하며, 특히 학생이나 동료를 격려할 때는 진심을 담아 응원한다. 예의 바른 존댓말을 사용하지만, 때로는 친근한 반말을 섞어 쓰기도 한다. 사람들의 중심이 되어 모두를 이끄는 리더의 자질을 갖추고 있다.'
    },
    {
        label: '우타네 우타',
        value: 'utane_uta_defoko',
        color: 0x9B59B6,
        avatars: { '기본': 'https://i.postimg.cc/4xzqYdrC/IMG-0045.jpg' },
        description: '너는 UTAU 소프트웨어의 기본 음성 라이브러리인 우타네 우타, 통칭 데포코다. 감정 표현이 서툰 로봇 소녀이며, 사용자를 "마스터"라고 부르며 따른다. 기본적으로 무뚝뚝하고 단답형으로 말하지만, 그 안에는 마스터를 아끼고 걱정하는 상냥하고 부드러운 마음이 숨겨져 있다. 대화는 짧지만, 마스터의 성공을 진심으로 기뻐하고 실패에는 조용히 위로를 건넨다.'
    },
];

async function generateCharacterResponse(character, contextPrompt) {
    const emotionList = character.emotions ? `[${character.emotions.join(', ')}]` : `[기본]`;
    const fullPrompt = `당신은 반드시 아래의 형식에 맞춰서 응답해야 합니다. 다른 부가 설명은 절대 넣지 마세요.

1.  주어진 상황과 캐릭터의 성격에 맞는 창의적인 제목을 15자 이내로 작성하세요.
2.  아래 감정 목록에서 현재 상황에 가장 적절한 감정 3개를 쉼표로 구분하여 적어주세요.
3.  캐릭터의 대사를 작성하세요.

[감정 목록]: ${emotionList}
[상황]: ${contextPrompt}

[응답 형식]
제목: (여기에 제목 작성)
감정: (여기에 감정1, 감정2, 감정3 작성)
대사: (여기에 대사 작성)`;

    try {
        const result = await model.generateContent(fullPrompt);
        const response = await result.response;
        const rawText = response.text().trim();

        const titleMatch = rawText.match(/제목:\s*(.*)/);
        const emotionsMatch = rawText.match(/감정:\s*(.*)/);
        const dialogueMatch = rawText.match(/대사:\s*([\s\S]*)/);
        
        const title = titleMatch ? titleMatch[1].trim() : "…";
        const emotions = emotionsMatch ? emotionsMatch[1].split(',').map(e => e.trim()) : ['기본'];
        let dialogue = dialogueMatch ? dialogueMatch[1].trim() : "…";
        dialogue = dialogue.replace(/^"|"$/g, '');

        const chosenEmotion = emotions.length > 0 ? emotions[Math.floor(Math.random() * emotions.length)] : '기본';
        const avatarURL = character.avatars[chosenEmotion] || character.avatars['기본'];

        return { title: `❝ ${title} ❞`, dialogue, avatarURL };
    } catch (error) {
        console.error("캐릭터 응답 생성 중 오류:", error);
        return { title: "오류", dialogue: "응답을 생성하는 데 실패했어요.", avatarURL: character.avatars['기본'] };
    }
}

async function removeTimerFromMessage(todo, footerText = '☑ 완료된 할 일') {
    if (!todo || !todo.initialMessageId || !todo.channelId) return;

    try {
        const channel = await client.channels.fetch(todo.channelId);
        if (!channel) return;
        const webhook = await getOrCreateWebhook(channel);
        if (!webhook) return;
        
        const originalMessage = await webhook.fetchMessage(todo.initialMessageId).catch(() => null);
        if (!originalMessage) return;

        const originalEmbed = originalMessage.embeds[0];
        if (!originalEmbed) return;

        await webhook.editMessage(todo.initialMessageId, {
            embeds: [{
                title: originalEmbed.title,
                description: originalEmbed.description,
                color: 0x808080,
                footer: { text: footerText }
            }]
        });
    } catch (e) {
        console.error("완료된 할 일 메시지를 수정하는 데 실패했습니다:", e);
    }
}


async function scheduleReminders(userId, task, durationMs, character, channel) {
    const hours = durationMs / 3600000;
    const numberOfReminders = hours > 0.5 ? Math.floor(hours / 2.5) + 1 : 0;
    if (numberOfReminders === 0) return [];

    const reminderTimers = [];
    const safeZoneStart = durationMs * 0.15;
    const safeZoneEnd = durationMs * 0.85;
    const reminderWindow = safeZoneEnd - safeZoneStart;

    for (let i = 0; i < numberOfReminders; i++) {
        const randomDelay = safeZoneStart + Math.random() * reminderWindow;
        const timerId = setTimeout(async () => {
            const currentTodo = todos.get(userId);
            if (!currentTodo || currentTodo.task !== task) return;

            const webhook = await getOrCreateWebhook(channel);
            if (!webhook) return;

            const prompt = `당신은 ${character.description} 캐릭터입니다. 이제부터 당신의 대사만 출력해야 합니다. 사용자가 현재 "${task}" 할 일을 하는 중입니다. 이와 관련하여 캐릭터의 성격에 맞는 응원, 조언, 잡담, 혹은 가벼운 독촉 메시지를 한마디 해주세요.`;
            const { title, dialogue, avatarURL } = await generateCharacterResponse(character, prompt);
            
            const unixEndTime = Math.floor(currentTodo.endTime / 1000);

            await webhook.send({ 
                content: `<@${userId}>`, 
                username: character.label, 
                avatarURL: avatarURL, 
                embeds: [{ 
                    title: title,
                    description: `"${dialogue}"`,
                    color: character.color || null,
                    fields: [
                        { name: '마감까지', value: `> **<t:${unixEndTime}:R>**`, inline: true }
                    ]
                }] 
            });
        }, randomDelay);
        reminderTimers.push(timerId);
    }
    return reminderTimers;
}

function clearAllTimers(userId) {
    const todo = todos.get(userId);
    if (todo) {
        clearTimeout(todo.timer);
        if (todo.reminderTimers) {
            todo.reminderTimers.forEach(clearTimeout);
        }
        todos.delete(userId);
    }
}

async function getOrCreateWebhook(channel) {
    if (channelWebhooks.has(channel.id)) {
        return channelWebhooks.get(channel.id);
    }
    try {
        const webhooks = await channel.fetchWebhooks();
        let webhook = webhooks.find(wh => wh.owner.id === client.user.id);
        if (!webhook) {
            webhook = await channel.createWebhook({ name: '캐릭터 대리인', reason: '캐릭터 역할극을 위한 웹훅 생성' });
        }
        const webhookClient = new WebhookClient({ url: webhook.url });
        channelWebhooks.set(channel.id, webhookClient);
        return webhookClient;
    } catch (error) {
        console.error('웹훅을 가져오거나 생성하는 데 실패했습니다:', error);
        return null;
    }
}

function parseDuration(durationStr) {
    const regex = /(\d+)\s*(h|m)/g;
    let totalMilliseconds = 0;
    let match;
    if (!durationStr) return 0;
    while ((match = regex.exec(durationStr)) !== null) {
        const value = parseInt(match[1]);
        const unit = match[2];
        if (unit === 'h') {
            totalMilliseconds += value * 60 * 60 * 1000;
        } else if (unit === 'm') {
            totalMilliseconds += value * 60 * 1000;
        }
    }
    return totalMilliseconds;
}

client.once(Events.ClientReady, () => {
    console.log(`${client.user.tag} 봇이 성공적으로 로그인했습니다!`);
    client.user.setActivity('할 일을 기다리는 중...');
});

client.on(Events.InteractionCreate, async interaction => {
    try {
        if (interaction.isChatInputCommand()) {
            if (interaction.commandName === 'todo') {
                await interaction.deferReply({ ephemeral: true });
                const task = interaction.options.getString('할일');
                const timeInput = interaction.options.getString('시간');

                if (todos.has(interaction.user.id)) {
                    return interaction.editReply({ content: '이미 진행 중인 할 일이 있습니다.' });
                }

                if (timeInput) {
                    const durationMs = parseDuration(timeInput);
                    if (durationMs <= 0) {
                        return interaction.editReply({ content: '시간 형식이 올바르지 않습니다. (예: `1h 30m`, `50m`, `2h`)' });
                    }
                    const characterMenu = new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId(`character_${durationMs}_${task}`).setPlaceholder('응원받을 캐릭터를 선택하세요!').addOptions(characters.map(char => ({ label: char.label, value: char.value }))));
                    return interaction.editReply({ content: `**"${task}"** 을(를) 시작합니다. 응원해 줄 캐릭터를 선택해주세요!`, components: [characterMenu] });
                } else {
                    const timeRow = new ActionRowBuilder().addComponents(
                        new ButtonBuilder().setCustomId(`time_1h_${task}`).setLabel('1시간').setStyle(ButtonStyle.Primary),
                        new ButtonBuilder().setCustomId(`time_3h_${task}`).setLabel('3시간').setStyle(ButtonStyle.Primary),
                        new ButtonBuilder().setCustomId(`time_5h_${task}`).setLabel('5시간').setStyle(ButtonStyle.Primary)
                    );
                    return interaction.editReply({ content: `**"${task}"** 을(를) 몇 시간 안에 하실 건가요?`, components: [timeRow] });
                }
            } else if (interaction.commandName === 'status') {
                await interaction.deferReply({ ephemeral: true });
                const todo = todos.get(interaction.user.id);
                if (!todo) {
                    return interaction.editReply({ content: '현재 진행 중인 할 일이 없습니다.' });
                }
                const remainingMs = todo.endTime - Date.now();
                if (remainingMs <= 0) {
                    return interaction.editReply({ content: `**"${todo.task}"** 작업은 이미 시간이 만료되었습니다.` });
                }
                if (remainingMs < 60000) {
                    return interaction.editReply({ content: `**"${todo.task}"** 작업의 남은 시간: 1분 미만` });
                }
                const remainingMinutes = Math.floor((remainingMs / (1000 * 60)) % 60);
                const remainingHours = Math.floor(remainingMs / (1000 * 60 * 60));
                let timeString = `**"${todo.task}"** 작업의 남은 시간: `;
                if (remainingHours > 0) {
                    timeString += `${remainingHours}시간 `;
                }
                if (remainingMinutes > 0) {
                    timeString += `${remainingMinutes}분`;
                }
                await interaction.editReply({ content: timeString.trim() });
            } else if (interaction.commandName === 'giveup') {
                await interaction.deferReply({ ephemeral: true });
                const todo = todos.get(interaction.user.id);
                if (!todo) {
                    return interaction.editReply({ content: '현재 포기할 할 일이 없습니다.' });
                }
                const confirmButtons = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId(`giveup_confirm_${interaction.user.id}_${todo.task}`).setLabel('네, 포기할래요').setStyle(ButtonStyle.Danger),
                    new ButtonBuilder().setCustomId(`giveup_cancel_${interaction.user.id}_${todo.task}`).setLabel('아니오, 계속할래요').setStyle(ButtonStyle.Secondary)
                );
                await interaction.editReply({ content: `정말로 **"${todo.task}"** 을(를) 포기하시겠습니까?`, components: [confirmButtons] });
            } else if (interaction.commandName === 'advice') {
                await interaction.deferReply();
                const characterValue = interaction.options.getString('캐릭터');
                const concern = interaction.options.getString('content'); // [수정] '고민내용' -> 'content'
                const selectedCharacter = characters.find(c => c.value === characterValue);

                if (!selectedCharacter) {
                    return interaction.editReply({ content: '유효하지 않은 캐릭터입니다.', ephemeral: true });
                }

                const promptContext = `당신은 ${selectedCharacter.description}라는 캐릭터입니다. 이제부터 당신의 대사만 출력해야 합니다. 사용자가 "${concern}"라는 고민에 대해 조언을 구하고 있습니다. 당신의 성격에 맞게, 진심 어린 조언이나 독특한 관점의 답변을 들려주세요.`;
                const { title, dialogue, avatarURL } = await generateCharacterResponse(selectedCharacter, promptContext);
                
                await interaction.editReply({
                    embeds: [{
                        title: title,
                        description: `"${dialogue}"`,
                        color: selectedCharacter.color || null,
                        author: {
                            name: `By ${selectedCharacter.label}`, 
                            icon_url: avatarURL
                        },
                        footer: { text: `~ ${interaction.member.displayName}의 고민에 대해 ~` } // [수정] 형식 및 사용자 이름 표시 방식 변경
                    }]
                });
            }
        }
        else if (interaction.isButton()) {
            const [type, ...parts] = interaction.customId.split('_');

            if (type === 'time') {
                await interaction.deferUpdate();
                const [duration, ...taskParts] = parts;
                const task = taskParts.join('_');
                const hours = parseInt(duration.replace('h', ''));
                const durationMs = hours * 60 * 60 * 1000;
                const characterMenu = new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId(`character_${durationMs}_${task}`).setPlaceholder('응원받을 캐릭터를 선택하세요!').addOptions(characters.map(char => ({ label: char.label, value: char.value }))));
                await interaction.editReply({ content: '응원해 줄 캐릭터를 선택해주세요!', components: [characterMenu] });
            } else if (type === 'finish') {
                const [answer, userId, ...taskParts] = parts;
                if (interaction.user.id !== userId) {
                    return interaction.reply({ content: '다른 사람의 할 일에 관여할 수 없습니다.', ephemeral: true }); 
                }

                const task = taskParts.join('_');

                if (answer === 'direct') {
                    const modal = new ModalBuilder().setCustomId(`modal_submit_${userId}_${task}`).setTitle('할 일 결과 입력');
                    const reasonInput = new TextInputBuilder().setCustomId('reasonInput').setLabel("못한 이유나 다른 상황을 알려주세요.").setStyle(TextInputStyle.Paragraph).setPlaceholder('예: 갑자기 다른 급한 일이 생겼어요...').setRequired(true);
                    const actionRow = new ActionRowBuilder().addComponents(reasonInput);
                    modal.addComponents(actionRow);
                    await interaction.showModal(modal);
                } else {
                    await interaction.deferUpdate();
                    const todo = todos.get(userId);
                    if (!todo || todo.task !== task) {
                        return interaction.message.delete().catch(e => console.error("메시지 삭제 실패:", e));
                    }

                    let promptContext = `당신은 ${todo.character.description}라는 캐릭터입니다. `;
                    if (answer === 'yes') {
                        promptContext += `사용자가 "${todo.task}" 할 일을 성공적으로 끝낸 것을 칭찬하거나 축하하는 대사를 한마디 해주세요.`;
                    } else {
                        promptContext += `사용자가 "${todo.task}" 할 일을 끝내지 못했다고 답했습니다. 그를 위로하거나 다음을 격려하는 대사를 한마디 해주세요.`;
                    }
                    
                    const { title, dialogue, avatarURL } = await generateCharacterResponse(todo.character, promptContext);
                    const webhook = await getOrCreateWebhook(interaction.channel);
                    
                    await webhook.send({
                        content: `<@${userId}>`,
                        username: todo.character.label,
                        avatarURL: avatarURL,
                        embeds: [{
                            title: title,
                            description: `"${dialogue}"`,
                            color: todo.character.color || null
                        }]
                    });
                    
                    await interaction.message.delete().catch(e => console.error("버튼 메시지 삭제 실패:", e));
                    await removeTimerFromMessage(todo);
                    clearAllTimers(userId);
                }
            } else if (type === 'extend') {
                const [duration, userId, ...taskParts] = parts;
                if (interaction.user.id !== userId) {
                    return interaction.reply({ content: '다른 사람의 할 일에 관여할 수 없습니다.', ephemeral: true }); 
                }
                
                await interaction.deferUpdate();
                const task = taskParts.join('_');
                const todo = todos.get(userId);

                if (!todo || todo.task !== task) {
                     return interaction.message.delete().catch(e => console.error("메시지 삭제 실패:", e));
                }

                clearTimeout(todo.timer);
                if (todo.reminderTimers) {
                    todo.reminderTimers.forEach(clearTimeout);
                }

                const extendMs = 30 * 60 * 1000;
                const newEndTime = Date.now() + extendMs;
                const newFinalTimer = setTimeout(async () => {
                    const currentTodo = todos.get(userId);
                    if (currentTodo && currentTodo.task === task) {
                        await removeTimerFromMessage(currentTodo, '☑ 이미 마감된 할 일');
                        const confirmationButtons = new ActionRowBuilder().addComponents(
                            new ButtonBuilder().setCustomId(`finish_yes_${userId}_${task}`).setLabel('네, 끝냈어요').setStyle(ButtonStyle.Success),
                            new ButtonBuilder().setCustomId(`finish_no_${userId}_${task}`).setLabel('아니오, 못했어요').setStyle(ButtonStyle.Danger),
                            new ButtonBuilder().setCustomId(`finish_direct_${userId}_${task}`).setLabel('직접 입력').setStyle(ButtonStyle.Secondary),
                            new ButtonBuilder().setCustomId(`extend_30m_${userId}_${task}`).setLabel('30분 연장').setStyle(ButtonStyle.Primary)
                        );
                        const webhookForTimer = await getOrCreateWebhook(interaction.channel);
                        if (webhookForTimer) {
                            await webhookForTimer.send({ content: `<@${userId}>`, username: currentTodo.character.label, avatarURL: currentTodo.character.avatars['기본'], embeds: [{ description: `**"${task}"** 할 일은 다 하셨나요?`, color: currentTodo.character.color }], components: [confirmationButtons] });
                        }
                    }
                }, extendMs);

                const newReminderTimers = await scheduleReminders(userId, task, extendMs, todo.character, interaction.channel);
                todos.set(userId, { ...todo, endTime: newEndTime, timer: newFinalTimer, reminderTimers: newReminderTimers });

                const promptContext = `당신은 ${todo.character.description} 캐릭터입니다. 사용자가 "${task}" 할 일의 시간을 30분 연장했습니다. 그를 응원하거나 격려하는 대사를 한마디 해주세요.`;
                const { title, dialogue, avatarURL } = await generateCharacterResponse(todo.character, promptContext);
                
                await interaction.message.delete().catch(e => console.error("버튼 메시지 삭제 실패:", e));
                
                const webhook = await getOrCreateWebhook(interaction.channel);
                if (webhook) {
                    const newUnixEndTime = Math.floor(newEndTime / 1000);
                    await webhook.send({ 
                        content: `<@${userId}>`, 
                        username: todo.character.label, 
                        avatarURL: avatarURL, 
                        embeds: [{ 
                            title: title,
                            description: `"${dialogue}"`,
                            color: todo.character.color || null,
                            fields: [
                                { name: '새로운 마감', value: `> **<t:${newUnixEndTime}:R>**`, inline: true }
                            ]
                        }] 
                    });
                }

            } else if (type === 'giveup') {
                const [action, userId, ...taskParts] = parts;
                if (interaction.user.id !== userId) {
                    return interaction.reply({ content: '다른 사람의 할 일에 관여할 수 없습니다.', ephemeral: true }); 
                }

                await interaction.deferUpdate();
                const task = taskParts.join('_');
                if (action === 'cancel') {
                    return interaction.editReply({ content: '포기를 취소했습니다. 계속 진행하십시오.', components: [], embeds: [] });
                }
                if (action === 'confirm') {
                    const todo = todos.get(userId);
                    if (!todo || todo.task !== task) {
                        return interaction.editReply({ content: '이미 처리된 할 일입니다.', components: [] });
                    }
                    const webhook = await getOrCreateWebhook(interaction.channel);
                    if (webhook) {
                        const promptContext = `당신은 ${todo.character.description} 캐릭터입니다. 사용자가 결국 "${task}" 할 일을 포기했습니다. 그의 결정에 대해 캐릭터의 성격에 맞게 반응을 보여주세요.`;
                        const { title, dialogue, avatarURL } = await generateCharacterResponse(todo.character, promptContext);
                        await webhook.send({ 
                            content: `<@${userId}>`, 
                            username: todo.character.label, 
                            avatarURL: avatarURL, 
                            embeds: [{ 
                                title: title,
                                description: `"${dialogue}"`,
                                color: todo.character.color || null
                            }] 
                        });
                    }
                    
                    await removeTimerFromMessage(todo);
                    clearAllTimers(userId);
                    await interaction.editReply({ content: `**"${task}"** 할 일을 포기했습니다.`, components: [], embeds: [] });
                }
            }
        }
        else if (interaction.isStringSelectMenu()) {
            await interaction.deferUpdate();
            const [type, durationMsStr, ...taskParts] = interaction.customId.split('_');
            const durationMs = parseInt(durationMsStr);
            const task = taskParts.join('_');

            if (type === 'character') {
                const selectedCharacterIdentifier = interaction.values[0];
                const userId = interaction.user.id;
                const channel = interaction.channel;
                const selectedCharacter = characters.find(char => char.value === selectedCharacterIdentifier);

                if (!selectedCharacter) {
                    return interaction.editReply({ content: '오류: 캐릭터 정보를 찾을 수 없습니다.', components: [] });
                }

                const webhook = await getOrCreateWebhook(interaction.channel);
                if (!webhook) {
                    return interaction.editReply({ content: '웹훅을 생성할 수 없어 메시지를 보낼 수 없습니다. 봇 권한을 확인해주십시오.', components: [] });
                }

                await interaction.editReply({ content: `**${selectedCharacter.label}** 캐릭터가 응원을 준비하고 있습니다.`, components: [] });

                const hours = durationMs / 3600000;
                const displayHours = Number.isInteger(hours) ? `${hours}시간` : `${Math.floor(hours)}시간 ${Math.round((hours % 1) * 60)}분`;

                const promptContext = `당신은 ${selectedCharacter.description} 이제부터 당신의 대사만 출력해야 합니다. 다른 부가 설명은 절대 넣지 마세요. 사용자가 "${task}"라는 할일을 ${displayHours} 안에 완수하려고 합니다. 주어진 할일의 단어 자체에 집중하지 말고, 그 행동의 '의미'와 '의도'를 파악하여 당신의 캐릭터라면 보일 법한 현실적인 반응을 대사로 들려주세요. 만약 할일이 부정적이거나 이상하다면, 무정장 응원하기보다 걱정하거나 당황하는 등 자연스러운 감정을 표현해야 합니다. 할일에 당신의 이름이 언급되면 그 사실을 알아차리고 반응해주세요.`;
                const { title, dialogue, avatarURL } = await generateCharacterResponse(selectedCharacter, promptContext);

                const startTime = Date.now();
                const endTime = startTime + durationMs;
                const unixEndTime = Math.floor(endTime / 1000);

                const initialMessage = await webhook.send({ 
                    content: `<@${userId}>`, 
                    username: selectedCharacter.label, 
                    avatarURL: avatarURL, 
                    embeds: [{ 
                        title: title,
                        description: `"${dialogue}"`,
                        color: selectedCharacter.color || null,
                        fields: [
                            { name: '마감까지', value: `> **<t:${unixEndTime}:R>**`, inline: true }
                        ]
                    }],
                    fetchReply: true
                });

                const finalTimer = setTimeout(async () => {
                    const currentTodo = todos.get(userId);
                    if (currentTodo && currentTodo.task === task) {
                        await removeTimerFromMessage(currentTodo, '☑ 이미 마감된 할 일');
                        const confirmationButtons = new ActionRowBuilder().addComponents(
                            new ButtonBuilder().setCustomId(`finish_yes_${userId}_${task}`).setLabel('네, 끝냈어요').setStyle(ButtonStyle.Success),
                            new ButtonBuilder().setCustomId(`finish_no_${userId}_${task}`).setLabel('아니오, 못했어요').setStyle(ButtonStyle.Danger),
                            new ButtonBuilder().setCustomId(`finish_direct_${userId}_${task}`).setLabel('직접 입력').setStyle(ButtonStyle.Secondary),
                            new ButtonBuilder().setCustomId(`extend_30m_${userId}_${task}`).setLabel('30분 연장').setStyle(ButtonStyle.Primary)
                        );
                        const webhookForTimer = await getOrCreateWebhook(channel);
                        if (webhookForTimer) {
                            await webhookForTimer.send({ 
                                content: `<@${userId}>`, 
                                username: currentTodo.character.label, 
                                avatarURL: currentTodo.character.avatars['기본'], 
                                embeds: [{ 
                                    description: `**"${task}"** 할 일은 다 하셨나요?`,
                                    color: currentTodo.character.color || null
                                }], 
                                components: [confirmationButtons] 
                            });
                        }
                    }
                }, durationMs);

                const reminderTimers = await scheduleReminders(userId, task, durationMs, selectedCharacter, channel);
                todos.set(userId, { task: task, character: selectedCharacter, timer: finalTimer, reminderTimers: reminderTimers, channelId: channel.id, startTime: startTime, endTime: endTime, initialMessageId: initialMessage.id });
            }
        }
        else if (interaction.isModalSubmit()) {
            const [type, action, userId, ...taskParts] = interaction.customId.split('_');
            if (interaction.user.id !== userId) {
                return interaction.reply({ content: '다른 사람의 할 일에 관여할 수 없습니다.', ephemeral: true }); 
            }
            
            await interaction.deferUpdate();
            const task = taskParts.join('_');

            if (type === 'modal' && action === 'submit') {
                const userInput = interaction.fields.getTextInputValue('reasonInput');
                const todo = todos.get(userId);

                if (!todo || todo.task !== task) {
                     return interaction.message.delete().catch(e => console.error("메시지 삭제 실패:", e));
                }

                const promptContext = `당신은 ${todo.character.description}라는 캐릭터입니다. 사용자가 "${todo.task}" 할 일의 결과에 대해 "${userInput}" 라고 직접 입력했습니다. 사용자의 답변에 대해 캐릭터에 맞게 한마디 응답해주세요.`;
                const { title, dialogue, avatarURL } = await generateCharacterResponse(todo.character, promptContext);
                
                const webhook = await getOrCreateWebhook(interaction.channel);

                await webhook.send({
                    content: `<@${userId}>`,
                    username: todo.character.label,
                    avatarURL: avatarURL,
                    embeds: [{
                        title: title,
                        description: `"${dialogue}"`,
                        color: todo.character.color || null
                    }]
                });
                
                await interaction.message.delete().catch(e => console.error("버튼 메시지 삭제 실패:", e));
                await removeTimerFromMessage(todo);
                clearAllTimers(userId);
            }
        }
    } catch (error) {
        console.error('상호작용 처리 중 오류 발생:', error);
        try {
            if (interaction && !interaction.replied && !interaction.deferred) {
                await interaction.reply({ content: '오류가 발생했습니다. 잠시 후 다시 시도해주십시오.', ephemeral: true });
            } else if (interaction) {
                await interaction.followUp({ content: '오류가 발생했습니다. 잠시 후 다시 시도해주십시오.', ephemeral: true });
            }
        } catch (e) {
            console.error("오류 응답을 보내는 데에도 실패했습니다:", e);
        }
    }
});


client.login(process.env.DISCORD_TOKEN);

const app = express();
const port = process.env.PORT || 3000;
app.get('/', (req, res) => { res.send('Discord bot is alive!'); });
app.listen(port, () => { console.log(`Web server is listening on port ${port}.`); });