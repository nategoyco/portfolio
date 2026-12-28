// The handler lives in lib/api/onboard.js.
import handler from '../../lib/api/onboard';

export const config = { maxDuration: 60, api: { bodyParser: { sizeLimit: '200kb' } } };
export default handler;
