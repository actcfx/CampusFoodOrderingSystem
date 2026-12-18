const net = require('node:net');
const originalListen = net.Server.prototype.listen;
net.Server.prototype.listen = function(...args) {
    if (args[0] === 3000) args[0] = 3100;
    return originalListen.apply(this, args);
};
const { NestFactory } = require('@nestjs/core');
const { readFileSync } = require('node:fs');
const NativeDate = Date;
class TestDate extends NativeDate {
    constructor(...values) { super(...(values.length ? values : [Number(readFileSync(`${process.env.UAT_TEMP}/clock.txt`, 'utf8'))])); }
    static now() { return Number(readFileSync(`${process.env.UAT_TEMP}/clock.txt`, 'utf8')); }
}
global.Date = TestDate;
const original = NestFactory.create.bind(NestFactory);
NestFactory.create = async (...args) => {
    const app = await original(...args);
    const listen = app.listen.bind(app);
    const cors = app.enableCors.bind(app);
    app.listen = () => listen(3100, '127.0.0.1');
    app.enableCors = options => cors({ ...options, origin: ['http://127.0.0.1:5174'] });
    return app;
};
