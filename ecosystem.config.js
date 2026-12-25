/**
 * PM2 process definition for the Hostinger VPS.
 *
 * The app is the Next.js standalone server, deployed to /var/www/5e/current
 * (a symlink to the active release — see scripts/deploy.sh). `pm2 startup`
 * + `pm2 save` once on the VPS makes it survive reboots.
 */
module.exports = {
  apps: [
    {
      name: "5e-web",
      cwd: "/var/www/5e/current",
      script: "server.js",
      instances: 1,
      exec_mode: "fork",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
        HOSTNAME: "127.0.0.1", // nginx is the only public listener
      },
      max_memory_restart: "512M",
      out_file: "/var/www/5e/logs/out.log",
      error_file: "/var/www/5e/logs/error.log",
      merge_logs: true,
      time: true,
    },
  ],
};
