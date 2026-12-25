const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

const SALT_ROUNDS = 12;
// Compared against when the email is unknown, so both failures take similar time.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', SALT_ROUNDS);

// Never return passwordHash to the client.
const toPublicUser = ({ id, name, email }) => ({ id, name, email });

function createAuthService({ prisma, jwtSecret, jwtExpiresIn }) {
  const session = (user) => ({
    token: jwt.sign({}, jwtSecret, {
      algorithm: 'HS256',
      subject: String(user.id),
      expiresIn: jwtExpiresIn,
    }),
    user: toPublicUser(user),
  });

  return {
    async register({ name, email, password }) {
      const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
      try {
        return session(await prisma.user.create({ data: { name, email, passwordHash } }));
      } catch (err) {
        // P2002: unique constraint. Also covers two simultaneous sign-ups.
        if (err.code === 'P2002') throw new AppError(409, 'An account with this email already exists.');
        throw err;
      }
    },

    async login({ email, password }) {
      const user = await prisma.user.findUnique({ where: { email } });
      const matches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
      if (!user || !matches) throw new AppError(401, 'Invalid email or password.');
      return session(user);
    },

    async getUser(id) {
      const user = await prisma.user.findUnique({ where: { id } });
      if (!user) throw new AppError(401, 'Please log in again.');
      return toPublicUser(user);
    },
  };
}

module.exports = createAuthService;
