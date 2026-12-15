
export default () => ({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 3000),

  database: {
    url: process.env.DATABASE_URL,
  },

  jwt: {
    secret: process.env.JWT_SECRET,
    accessTokenTtl: Number(process.env.JWT_ACCESS_TOKEN_TTL ?? 900),
    issuer: process.env.JWT_ISSUER ?? 'stamply-api',
    audience: process.env.JWT_AUDIENCE ?? 'stamply-web',
  },
});
