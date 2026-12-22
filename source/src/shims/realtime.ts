/** Live channels aren't used, so their code is left out of the download. */
export class RealtimeClient { accessToken = null; setAuth() { return Promise.resolve(); } channel(): never { throw new Error("Not included"); } getChannels() { return []; } removeChannel() {} removeAllChannels() {} connect() {} disconnect() {} }
export const REALTIME_LISTEN_TYPES = {}, REALTIME_POSTGRES_CHANGES_LISTEN_EVENT = {}, REALTIME_PRESENCE_LISTEN_EVENTS = {}, REALTIME_SUBSCRIBE_STATES = {}, REALTIME_CHANNEL_STATES = {}, WebSocketFactory = {}; export class RealtimeChannel {} export class RealtimePresence {}
