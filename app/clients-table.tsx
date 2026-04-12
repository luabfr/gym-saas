'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog'

import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'

import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

type Client = {
	id: string
	name: string
	dni: string
	payment_status: 'al_dia' | 'debe'
	last_payment_date: string | null
	plan_name: string
	plan_price: number
}

type Props = {
	members: Client[]
	selectedMonth: string
	revenue: number
	onCreatePayment: (formData: FormData) => Promise<void>
}

export default function ClientsTable({
	members,
	selectedMonth,
	revenue,
	onCreatePayment,
}: Props) {
	const router = useRouter()

	const [search, setSearch] = useState('')
	const [filter, setFilter] = useState<'all' | 'debt'>('all')
	const [selectedClient, setSelectedClient] = useState<Client | null>(null)
	const [loading, setLoading] = useState(false)

	const filtered = members
		.filter((m) =>
			m.name.toLowerCase().includes(search.toLowerCase())
		)
		.filter((m) =>
			filter === 'debt' ? m.payment_status !== 'al_dia' : true
		)

	return (
		<main className="p-6 space-y-6">

			<h1 className="text-2xl font-bold">GymControl</h1>


			{/* 📊 DASHBOARD */}
			<div className="grid grid-cols-3 gap-4">
				<Card>
					<CardHeader><CardTitle>Total</CardTitle></CardHeader>
					<CardContent>{members.length}</CardContent>
				</Card>

				<Card>
					<CardHeader><CardTitle>Pagaron</CardTitle></CardHeader>
					<CardContent>
						{members.filter(m => m.payment_status === 'al_dia').length}
					</CardContent>
				</Card>

				<Card>
					<CardHeader><CardTitle>Ingresos</CardTitle></CardHeader>
					<CardContent>${revenue}</CardContent>
				</Card>
			</div>

			{/* 🔍 BUSCADOR */}
			<Input
				placeholder="Buscar alumno..."
				value={search}
				onChange={(e) => setSearch(e.target.value)}
			/>


			{/* 📋 RESULTADOS */}
			<Card>
				<CardHeader className="flex flex-row items-center justify-between">
					<CardTitle>Alumnos</CardTitle>
					<div className="flex gap-2">
						<Button
							variant={filter === 'all' ? 'default' : 'outline'}
							onClick={() => setFilter('all')}
						>
							Todos
						</Button>

						<Button
							variant={filter === 'debt' ? 'default' : 'outline'}
							onClick={() => setFilter('debt')}
						>
							Deudores
						</Button>
					</div>
				</CardHeader>

				<CardContent className="space-y-2">
					{filtered.map((m) => (
						<div
							key={m.id}
							className="flex justify-between items-center border p-3 rounded"
						>
							<div>
								<div className="font-medium">{m.name}</div>
								<div className="text-sm text-gray-500">{m.dni}</div>
							</div>

							<div className="flex items-center gap-3">
								<Badge
									variant={
										m.payment_status === 'al_dia'
											? 'success'
											: 'destructive'
									}
								>
									{m.payment_status === 'al_dia'
										? 'Al día'
										: 'Debe'}
								</Badge>

								<Button size="sm" onClick={() => setSelectedClient(m)}>
									Pagar
								</Button>
							</div>
						</div>
					))}
				</CardContent>
			</Card>

			{/* 💳 MODAL */}
			<Dialog
				open={!!selectedClient}
				onOpenChange={() => setSelectedClient(null)}
			>
				<DialogContent>

					<DialogHeader>
						<DialogTitle>
							Registrar pago - {selectedClient?.name}
						</DialogTitle>
					</DialogHeader>

					{selectedClient && (
						<form
							action={async (formData) => {
								try {
									setLoading(true)

									await onCreatePayment(formData)

									toast.success('Pago registrado', {
										description: `Monto: $${formData.get('amount')}`,
									})

									setSelectedClient(null)
								} catch (e) {
									toast.error('Error', {
										description: 'No se pudo registrar el pago',
									})
								} finally {
									setLoading(false)
								}
							}}
							className="space-y-4"
						>

							<input type="hidden" name="client_id" value={selectedClient.id} />
							<input type="hidden" name="period" value={selectedMonth} />

							<div className="rounded-md border p-3">
								<div className="text-sm text-muted-foreground">Plan</div>
								<div className="text-base font-medium">
									{selectedClient.plan_name} - ${' '}
									{new Intl.NumberFormat('es-AR').format(
										selectedClient.plan_price
									)}
								</div>
							</div>

							<div>
								<label>Método</label>
								<select
									name="method"
									className="w-full border px-2 py-2 rounded"
								>
									<option value="cash">Efectivo</option>
									<option value="transfer">Transferencia</option>
									<option value="mercadopago">MercadoPago</option>
									<option value="credit">Crédito</option>
								</select>
							</div>

							<div className="flex justify-end gap-2">
								<Button
									type="button"
									variant="outline"
									onClick={() => setSelectedClient(null)}
								>
									Cancelar
								</Button>

								<Button disabled={loading}>
									{loading ? 'Procesando...' : 'Confirmar'}
								</Button>
							</div>

						</form>
					)}

				</DialogContent>
			</Dialog>

		</main>
	)
}
