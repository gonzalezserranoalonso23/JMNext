import DailyInformation from '@/pages/daily-information/DailyInformation'
import ProtectedPage from '@/components/templates/ProtectedPage'
import { getProtectedServerSideProps } from '@/auth/serverAuth'

export const getServerSideProps = getProtectedServerSideProps

export default function DailyInformationPage(pageProps) {
  return <ProtectedPage {...pageProps}><DailyInformation /></ProtectedPage>
}
