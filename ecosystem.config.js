module.exports = {
	apps: [
		{
			name: 'front-server',
			namespace: 'front',
			script: './dist/apps/front/server/server.mjs',
			watch: false,
			max_memory_restart: '250M',
			error_file: './log/error-front-server.log',
			out_file: './log/front-server.log',
			log_date_format: 'YYYY-MM-DD HH:mm Z',
			time: true,
			env: {
				NODE_ENV: 'development',
			},
			env_production: {
				NODE_ENV: 'production',
			},
		},
		{
			name: 'workers',
			namespace: 'workers',
			script: './dist/apps/workers/main.js',
			watch: false,
			max_memory_restart: '1024M',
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
		{
			name: 'worker-call',
			namespace: 'worker-call',
			script: './dist/apps/worker-call/main.js',
			watch: false,
			max_memory_restart: '512M',
			error_file: './log/error-worker-call.log',
			out_file: './log/worker-call.log',
			log_date_format: 'YYYY-MM-DD HH:mm Z',
			time: true,
			env: {
				NODE_ENV: 'development',
			},
			env_production: {
				NODE_ENV: 'production',
			},
		},
		{
			name: 'worker-hit',
			namespace: 'worker-hit',
			script: './dist/apps/worker-hit/main.js',
			watch: false,
			max_memory_restart: '512M',
			error_file: './log/error-worker-hit.log',
			out_file: './log/worker-hit.log',
			log_date_format: 'YYYY-MM-DD HH:mm Z',
			time: true,
			env: {
				NODE_ENV: 'development',
			},
			env_production: {
				NODE_ENV: 'production',
			},
		},
		{
			name: 'worker-avito',
			namespace: 'worker-avito',
			script: './dist/apps/worker-avito/main.js',
			watch: false,
			max_memory_restart: '2048M',
			error_file: './log/error-worker-avito.log',
			out_file: './log/worker-avito.log',
			log_date_format: 'YYYY-MM-DD HH:mm Z',
			time: true,
			env: {
				NODE_ENV: 'development',
			},
			env_production: {
				NODE_ENV: 'production',
			},
		},
		{
			name: 'back',
			namespace: 'back',
			script: './dist/apps/back/main.js',
			watch: false,
			max_memory_restart: '1024M',
			error_file: './log/error-back.log',
			out_file: './log/back.log',
			log_date_format: 'YYYY-MM-DD HH:mm Z',
			time: true,
			env: {
				NODE_ENV: 'development',
			},
			env_production: {
				NODE_ENV: 'production',
			},
		},
    {
      name: 'bull-board',
      namespace: 'bull-board',
      script: './dist/apps/bull-board/main.js',
      watch: false,
      max_memory_restart: '512M',
      error_file: './log/error-bull-board.log',
      out_file: './log/bull-board.log',
      log_date_format: 'YYYY-MM-DD HH:mm Z',
      time: true,
      env: {
        NODE_ENV: 'development',
      },
      env_production: {
        NODE_ENV: 'production',
      },
    },
		{
			name: 'telegram',
			namespace: 'telegram',
			script: './dist/apps/telegram/main.js',
			watch: false,
			max_memory_restart: '1024M',
			error_file: './log/error-telegram.log',
			out_file: './log/telegram.log',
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
			//key: '/home/ns/.ssh/id_rsa.pub',
			user: 'api',
			host: '10.0.20.156',
			port: '22',
			ref: 'origin/main',
			repo: 'https://gitlab.com/nikaglichev/ets.git',
			path: '/home/api/ets',
			//"post-deploy": "yarn start:prod",
			'post-deploy': 'cd /home/api/ets && yarn install && yarn build && yarn start:prod',
			// && echo ns13101992 | sudo -S  docker-compose up -d && echo ns13101992 | sudo -S  docker restart nginx
		},
	},
};
