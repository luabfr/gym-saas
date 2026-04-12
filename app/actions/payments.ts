'use server'

import { supabase } from '@/lib/supabaseClient'

export async function markAsPaid(clientId: string) {
	const currentPeriod = new Date().toISOString().slice(0, 7)

	const { error } = await supabase.from('payments').insert({
		client_id: clientId,
		amount: 10000,
		method: 'cash',
		period: currentPeriod,
	})

	if (error) {
		throw new Error(error.message)
	}
}