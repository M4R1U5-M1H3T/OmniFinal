'use strict';
/**
 * One-time script: re-hashes all plain-text passwords in the Users table.
 *
 * Run once after adding bcrypt to the project:
 *   node scripts/fix-admin-password.js
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { User } = require('../models');

const SALT_ROUNDS = 12;

function isAlreadyHashed(pw) {
    return /^\$2[aby]\$/.test(pw);
}

(async () => {
    try {
        const users = await User.findAll();
        let fixed = 0;

        for (const user of users) {
            if (isAlreadyHashed(user.password)) {
                console.log('  [skip]  ' + user.email + ' - already hashed');
                continue;
            }
            const hashed = await bcrypt.hash(user.password, SALT_ROUNDS);
            await user.update({ password: hashed });
            console.log('  [fixed] ' + user.email + ' - plain text -> bcrypt hash');
            fixed++;
        }

        console.log('\nDone. ' + fixed + ' password(s) updated.');
        process.exit(0);
    } catch (err) {
        console.error('Error:', err.message);
        process.exit(1);
    }
})();
