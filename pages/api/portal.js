// The handler lives in lib/api/portal.js (unchanged from the old /api function).
import handler from '../../lib/api/portal';

export const config = { api: { bodyParser: { sizeLimit: '6mb' }, responseLimit: false } };
export default handler;
