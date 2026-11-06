const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
let groupMessagesWithBusinesses, extractBusinessIds, parseRequestedCount, hasFinalAnswer;
const business = (id) => ({ id, name: 'עסק לדוגמה' });
const read = (results, status = 'success') => ({ role: 'assistant', content: '', tool_calls: [{ name: 'read_Business', status, results }] });
const user = (content) => ({ role: 'user', content });
const reply = (content) => ({ role: 'assistant', content });

before(async () => {
    const presentationUrl = pathToFileURL(path.join(__dirname, 'resultPresentation.js')).href;
    const presentation = await import(presentationUrl);
    ({ parseRequestedCount, hasFinalAnswer } = presentation);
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

test('all tools in one turn form one card block despite preambles and later text', () => {
    const groups = groupMessagesWithBusinesses([
        user('מצא לי 2 עסקים'), reply('אני מחפש, האם להציג?'),
        read([business('business_12345678')]), reply('מצאתי עסק אחד'),
        read({ items: [business('business_23456789'), business('business_12345678')] }),
        { role: 'assistant', content: '', tool_calls: [{ name: 'save_memory', status: 'success', results: 'saved' }] },
        reply('מצאתי 6 עסקים. רוצה שאציג אותם?'),
    ]);
    assert.equal(groups.length, 2);
    assert.deepEqual(groups[1].businessIds, ['business_12345678', 'business_23456789']);
    assert.equal(groups[1].message.content, '');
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