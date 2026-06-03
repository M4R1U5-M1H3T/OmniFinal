'use strict';

const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const { User, Role, RolePermission, Permission } = require('../../models');

const SALT_ROUNDS = 12;
const JWT_SECRET  = process.env.JWT_SECRET  || 'fallback_secret_change_in_production';
const JWT_EXPIRY  = process.env.JWT_EXPIRY  || '2h';

/**
 * Load a user's full profile including role name and permission names.
 */
async function getUserProfile(userId) {
    const user = await User.findByPk(userId, {
        include: [{ model: Role }],
    });
    if (!user) return null;

    const rolePerms = await RolePermission.findAll({
        where: { role_id: user.role_id },
        include: [{ model: Permission }],
    });

    return {
        id:          user.id,
        username:    user.username,
        email:       user.email,
        role:        user.Role.name,
        permissions: rolePerms.map(rp => rp.Permission.name),
    };
}

/**
 * Sign a JWT token for the given user profile.
 */
function signToken(profile) {
    return jwt.sign(
        {
            sub:         profile.id,
            username:    profile.username,
            email:       profile.email,
            role:        profile.role,
            permissions: profile.permissions,
        },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRY }
    );
}

/**
 * Verify a JWT token. Returns the decoded payload or null.
 */
function verifyToken(token) {
    try {
        return jwt.verify(token, JWT_SECRET);
    } catch {
        return null;
    }
}

/**
 * Register a new user with the default 'user' role.
 * Password is hashed with bcrypt before storage.
 */
async function register({ username, email, password }) {
    if (!username || !email || !password)
        return { error: 'username, email and password are required.', status: 400 };

    const emailTaken = await User.findOne({ where: { email } });
    if (emailTaken)    return { error: 'Email already in use.',   status: 409 };

    const usernameTaken = await User.findOne({ where: { username } });
    if (usernameTaken)  return { error: 'Username already taken.', status: 409 };

    // Hash the password before storing
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    const user    = await User.create({ username, email, password: hashedPassword, role_id: 2 });
    const profile = await getUserProfile(user.id);
    const token   = signToken(profile);

    return { data: { ...profile, token }, status: 201 };
}

/**
 * Log in with email OR username + password.
 * Uses bcrypt.compare to safely check the hashed password.
 */
async function login({ email, password }) {
    if (!email || !password)
        return { error: 'email and password are required.', status: 400 };

    const { Op } = require('sequelize');
    // Accept either an email address or a username in the email field
    const user = await User.findOne({
        where: {
            [Op.or]: [{ email }, { username: email }],
        },
    });
    if (!user) return { error: 'Invalid email or password.', status: 401 };

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) return { error: 'Invalid email or password.', status: 401 };

    const profile = await getUserProfile(user.id);
    const token   = signToken(profile);

    return { data: { ...profile, token } };
}

module.exports = { register, login, verifyToken, signToken, getUserProfile };
