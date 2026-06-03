module.exports = {
    faker: {
        number: { int: () => 1 },
        music: { songName: () => 'Fake Song', genre: () => 'Rock' },
        person: { fullName: () => 'Fake Artist' },
        helpers: { arrayElement: (arr) => arr[0] },
        lorem: { sentence: () => 'Fake text' }
    }
};