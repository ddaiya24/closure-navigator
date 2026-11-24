import type {Metadata} from 'next'
import type {ReactNode} from 'react'
export const metadata:Metadata={title:'다음걸음 · 커뮤니티'}
// Standalone shell: do not copy over the team root layout.
export default function Layout({children}:{children:ReactNode}){return <html lang="ko"><body style={{margin:0}}>{children}</body></html>}
