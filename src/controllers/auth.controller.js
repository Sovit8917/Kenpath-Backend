// Express 5 forwards errors from async handlers to the error handler.
function createAuthController(authService) {
  return {
    register: async (req, res) => res.status(201).json(await authService.register(req.body)),
    login: async (req, res) => res.json(await authService.login(req.body)),
    me: async (req, res) => res.json({ user: await authService.getUser(req.userId) }),
  };
}

module.exports = createAuthController;
