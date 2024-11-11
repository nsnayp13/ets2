module.exports = {
  apps: [
    {
      name: 'workers',
      namespace: 'workers',
      script: './dist/apps/workers/main.js',
      watch: false,
      max_memory_restart: '550M',
      error_file: './log/error-workers.log',
      out_file: './log/workers.log',
      log_date_format: 'YYYY-MM-DD HH:mm Z',
      time: true,
      env: {
        NODE_ENV: 'development',
      },
      env_production: {
        NODE_ENV: 'production',
      },
    },

  ],
  deploy: {
    production: {
      key: '/home/api/.ssh/id_ed25519.pub',
      user: 'ns',
      host: '10.0.20.156',
      port: '22',
      ref: 'origin/main',
      repo: 'https://gitlab.com/nikaglichev/ets.git',
      path: '/home/api/ets',
      "post-deploy": "yarn start:prod"
    }
  },
};
