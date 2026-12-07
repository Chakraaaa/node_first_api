const http = require('node:http');

const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<h1>Bonjour, bienvenue sur mon serveur Node.js!</h1>');
});

server.listen(3000, () => {
    console.log('Le serveur HTTP écoute sur le port 3000');
});
