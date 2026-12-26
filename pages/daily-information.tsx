import DailyInformation from '@/pages/daily-information/DailyInformation'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'
import type { ProtectedPageData } from '@/types/pageProps'

export const getServerSideProps = getProtectedServerSideProps

export default function DailyInformationPage(pageProps: ProtectedPageData) {
  return <ProtectedPage {...pageProps}><DailyInformation /></ProtectedPage>
}
