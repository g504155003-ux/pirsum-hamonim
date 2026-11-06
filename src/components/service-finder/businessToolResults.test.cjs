const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
let groupMessagesWithBusinesses, extractBusinessIds, parseRequestedCount, hasFinalAnswer, isEmailOfferReply, getCompletedResultKey, mergeCompleteToolResults;
const business = (id) => ({ id, name: 'עסק לדוגמה' });
const read = (results, status = 'success') => ({ role: 'assistant', content: '', tool_calls: [{ name: 'read_Business', status, results }] });
const user = (content) => ({ role: 'user', content });
const reply = (content) => ({ role: 'assistant', content });

before(async () => {
    const presentationUrl = pathToFileURL(path.join(__dirname, 'resultPresentation.js')).href;
    const presentation = await import(presentationUrl);
    ({ parseRequestedCount, hasFinalAnswer, isEmailOfferReply } = presentation);
    ({ getCompletedResultKey, mergeCompleteToolResults } = await import(pathToFileURL(path.join(__dirname, 'conversationResults.js')).href));
    const source = fs.readFileSync(path.join(__dirname, 'businessToolResults.js'), 'utf8')
        .replaceAll("'@/components/service-finder/resultPresentation'", JSON.stringify(presentationUrl));
    ({ groupMessagesWithBusinesses, extractBusinessIds } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`));
});

test('requested count only comes from a count request, not parts of words or unrelated numbers', () => {
    for (const text of ['מישהו שמתקן מזגנים', 'באחת הערים', 'בשני אזורים', 'קייטרינג לגיל 3', 'רחוב מספר 4']) assert.equal(parseRequestedCount(text), null, text);
    assert.equal(parseRequestedCount('מצא לי שלושה בעלי מקצוע'), 3);
    assert.equal(parseRequestedCount('תן לי 4 צלמים'), 4);
    assert.equal(parseRequestedCount('אני רוצה 12 עסקים בבני ברק'), 12);
    assert.equal(parseRequestedCount('תראה לי 2'), 2);
    assert.equal(parseRequestedCount('מצא לי עסק אחד'), 1);
});

test('object, JSON, cursor page and legacy dictionary tool results all yield IDs', () => {
    const id = 'business_12345678';
    for (const results of [[business(id)], JSON.stringify([business(id)]), { items: [business(id)] }, { data: { records: [business(id)] } }, `[{\"name\": 'עסק', 'id': '${id}', 'created_date': datetime.datetime(2026, 11, 6)}]`]) {
        assert.deepEqual(extractBusinessIds(read(results)), [id]);
    }
});

test('failed, stopped, in-progress and non-business tools cannot supply cards', () => {
    for (const status of ['error', 'failed', 'stopped', 'running']) assert.deepEqual(extractBusinessIds(read([business('business_12345678')], status)), []);
    assert.deepEqual(extractBusinessIds(read({ success: false, items: [business('business_12345678')] })), []);
    assert.deepEqual(extractBusinessIds({ tool_calls: [{ name: 'read_Category', results: [business('category_12345678')] }] }), []);
});

test('the last nonempty search forms one card block despite preambles and later text', () => {
    const groups = groupMessagesWithBusinesses([
        user('מצא לי 2 עסקים'), reply('אני מחפש, האם להציג?'),
        read([business('business_12345678')]), reply('מצאתי עסק אחד'),
        read({ items: [business('business_23456789'), business('business_12345678')] }),
        { role: 'assistant', content: '', tool_calls: [{ name: 'save_memory', status: 'success', results: 'saved' }] },
        reply('מצאתי 6 עסקים. רוצה שאציג אותם?'),
    ]);
    assert.equal(groups.length, 2);
    assert.deepEqual(groups[1].businessIds, ['business_23456789', 'business_12345678']);
    assert.equal(groups[1].message.content, '');
});

test('successful searches offer email independently of generated final text', () => {
    for (const answer of [null, 'הנה העסקים שמצאתי לבקשתך.', 'האם לשלוח לך את פרטי העסקים למייל?']) {
        const messages = [user('חפש צלם'), read([business('business_12345678')])];
        if (answer) messages.push(reply(answer));
        const groups = groupMessagesWithBusinesses(messages);
        assert.equal(groups[1].offerEmail, true);
        assert.equal(groups[1].message.content, '', 'the question is rendered once beneath loaded cards');
    }
});

test('empty or failed searches do not offer to email results', () => {
    for (const tool of [read([]), read([business('business_12345678')], 'failed')]) {
        const groups = groupMessagesWithBusinesses([user('חפש צלם'), tool, reply('לא נמצאו עסקים')]);
        assert.equal(groups.some(group => group.offerEmail), false);
    }
});

test('email consent and decline keep the actual reply even if the agent rereads businesses', () => {
    for (const answer of ['כן', 'כן בבקשה', 'לא תודה', 'לא, תודה', 'אין צורך', 'person@example.com']) {
        assert.equal(isEmailOfferReply(answer), true);
        const groups = groupMessagesWithBusinesses([
            user('חפש צלם'), read([business('business_12345678')]), reply('האם לשלוח לך את פרטי העסקים למייל?'),
            user(answer), read([business('business_12345678')]), reply('תשובת המשך לשליחה'),
        ]);
        assert.equal(groups[3].offerEmail, false, answer);
        assert.equal(groups[3].message.content, 'תשובת המשך לשליחה', answer);
    }
});

test('email addresses after consent preserve the sending outcome without repeating the offer', () => {
    const groups = groupMessagesWithBusinesses([
        user('חפש צלם'), read([business('business_12345678')]), reply('האם לשלוח לך את פרטי העסקים למייל?'),
        user('כן'), reply('לאיזו כתובת מייל לשלוח?'),
        user('person@example.com'), read([business('business_12345678')]), reply('המייל נשלח בהצלחה'),
    ]);
    assert.equal(groups[5].offerEmail, false);
    assert.equal(groups[5].message.content, 'המייל נשלח בהצלחה');
});

test('a new search after an email offer receives its own offer', () => {
    const groups = groupMessagesWithBusinesses([
        user('חפש צלם'), read([business('business_12345678')]), reply('האם לשלוח לך את פרטי העסקים למייל?'),
        user('עכשיו חפש רואה חשבון'), read([business('business_23456789')]), reply('תוצאות חדשות'),
    ]);
    assert.equal(isEmailOfferReply('עכשיו חפש רואה חשבון'), false);
    assert.equal(groups[3].offerEmail, true);
    assert.deepEqual(groups[3].businessIds, ['business_23456789']);
});

test('tool-phase preambles are not displayed while results are pending', () => {
    const groups = groupMessagesWithBusinesses([user('חפש צלם'), reply('אבדוק ואעדכן'), read([], 'running')]);
    assert.equal(groups.length, 1);
});

test('cards do not require a final text response', () => {
    const groups = groupMessagesWithBusinesses([user('חפש צלם'), read([business('business_12345678')])]);
    assert.equal(groups.length, 2);
    assert.deepEqual(groups[1].businessIds, ['business_12345678']);
});

test('IDs and count limits are scoped to each user turn', () => {
    const groups = groupMessagesWithBusinesses([
        user('מצא לי עסק אחד'), read([business('business_12345678'), business('business_23456789')]), reply('תוצאות'),
        user('עכשיו רואה חשבון'), reply('לא נמצאו תוצאות'),
    ]);
    assert.equal(groups[1].businessIds.length, 1);
    assert.deepEqual(groups[3].businessIds, []);
    assert.equal(groups[3].message.content, 'לא נמצאו תוצאות');
});

test('profile details and email confirmations remain visible', () => {
    for (const question of ['ספר לי על העסק הזה', 'מה הכתובת של העסק?', 'מה שעות הפתיחה?', 'תן לי את הפרטים המלאים של העסק', 'שלח לי את הפרטים במייל']) {
        const groups = groupMessagesWithBusinesses([user(question), read([business('business_12345678')]), reply('התשובה המלאה')]);
        assert.equal(groups[1].message.content, 'התשובה המלאה', question);
        assert.equal(groups[1].offerEmail, false, question);
    }
});

test('hidden messages and system text never become a visible reply', () => {
    const groups = groupMessagesWithBusinesses([user('צלם'), { role: 'system', content: 'internal' }, { role: 'assistant', hidden: true, content: 'hidden' }, reply('לא נמצאו תוצאות')]);
    assert.equal(groups.length, 2);
    assert.equal(groups[1].message.content, 'לא נמצאו תוצאות');
});

test('intermediate tool text and previous-turn answers do not finish the current search', () => {
    assert.equal(hasFinalAnswer([user('קודם'), reply('תשובה קודמת')], 2), false);
    assert.equal(hasFinalAnswer([user('צלם'), { ...read([]), content: 'אני מחפש' }], 1), false);
    assert.equal(hasFinalAnswer([user('צלם'), read([]), reply('תשובה סופית')], 1), true);
});

test('a 50-character stream preview is replaced by the stored business result', () => {
    const id = '6a203f78a8d606e30ae762b2';
    const fullResult = `[{\"name\": 'עסק פירות', 'description': '${'תיאור העסק '.repeat(20)}', 'id': '${id}', 'created_date': datetime.datetime(2026, 11, 6)}]`;
    const fullTool = { ...read(fullResult), id: 'search-message' };
    const streamedTool = { ...fullTool, tool_calls: fullTool.tool_calls.map(call => ({ ...call, results: call.results.slice(0, 50) })) };
    const answer = { ...reply('הנה העסקים שמצאתי לבקשתך.'), id: 'answer-message' };
    const streamed = [user('עיצוב פירות'), streamedTool, answer];
    assert.deepEqual(extractBusinessIds(streamedTool), []);
    const restored = mergeCompleteToolResults(streamed, [fullTool]);
    assert.deepEqual(groupMessagesWithBusinesses(restored)[1].businessIds, [id]);
    const nextToken = streamed.map(message => message.id === answer.id ? { ...message, content: 'הנה העסקים שמצאתי לבקשתך. טקסט עדכני' } : message);
    const updated = mergeCompleteToolResults(nextToken, [fullTool]);
    assert.equal(updated.at(-1).content, 'הנה העסקים שמצאתי לבקשתך. טקסט עדכני');
    assert.deepEqual(extractBusinessIds(updated[1]), [id]);
});

test('completion keys stay stable for tokens and new requests, changing once for a new completed turn', () => {
    const firstTool = { ...read([]), id: 'tool-1' };
    const firstAnswer = { ...reply('תשובה'), id: 'answer-1' };
    const initial = [user('פירות'), firstTool];
    assert.equal(getCompletedResultKey(initial), '');
    const completed = [...initial, firstAnswer];
    const key = getCompletedResultKey(completed);
    assert.ok(key);
    assert.equal(getCompletedResultKey([...initial, { ...firstAnswer, content: 'תשובה מתעדכנת' }]), key);
    const nextTurn = [...completed, user('צלם'), { ...read([]), id: 'tool-2' }];
    assert.equal(getCompletedResultKey(nextTurn), key);
    assert.notEqual(getCompletedResultKey([...nextTurn, { ...reply('תשובה חדשה'), id: 'answer-2' }]), key);
});

test('stored results only hydrate matching messages and calls, never stale text or another search', () => {
    const live = { ...read('preview'), id: 'current', content: 'טקסט חי' };
    const unrelated = { ...read([business('other_business_123')]), id: 'previous' };
    assert.deepEqual(mergeCompleteToolResults([live], [unrelated]), [live]);
    const otherCall = { ...read([business('other_business_123')]), id: 'current', tool_calls: [{ name: 'read_Category', status: 'success', results: [] }] };
    assert.deepEqual(mergeCompleteToolResults([live], [otherCall]), [live]);
});

test('a refined business search replaces unrelated exploratory candidates and survives an empty follow-up', () => {
    const groups = groupMessagesWithBusinesses([
        user('עיצוב פירות'), read([business('unrelated_12345678')]),
        read([business('fruit_1234567890'), business('fruit_2345678901')]),
        read([]), reply('הנה העסקים שמצאתי לבקשתך.'),
    ]);
    assert.deepEqual(groups[1].businessIds, ['fruit_1234567890', 'fruit_2345678901']);
});