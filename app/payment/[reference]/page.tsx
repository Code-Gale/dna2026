import { PaymentClient } from './payment-client'

type PageProps = {
  params: Promise<{ reference: string }>
  searchParams: Promise<{ email?: string; token?: string }>
}

export default async function PaymentPage({ params, searchParams }: PageProps) {
  const { reference } = await params
  const { email = '', token } = await searchParams
  return <PaymentClient reference={reference} email={email} token={token} />
}