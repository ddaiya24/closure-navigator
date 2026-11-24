import {createCommunityHandler} from '@/lib/community/server/http'
// Fail closed until real server-session and transactional DB adapters are supplied.
const handler=createCommunityHandler(null)
export {handler as GET,handler as POST,handler as PATCH,handler as DELETE}
