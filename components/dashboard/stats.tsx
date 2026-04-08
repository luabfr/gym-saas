// components/dashboard/stats.tsx
import { Card, CardContent } from '@/components/ui/card'

export function Stats({ members }: any) {
	const total = members.length
	const paid = members.filter((m: any) => m.payments?.length > 0).length
	const unpaid = total - paid

	return (
		<div className="grid grid-cols-3 gap-4">
			<Card>
				<CardContent className="p-4">
					<p className="text-sm">Total alumnos</p>
					<p className="text-2xl font-bold">{total}</p>
				</CardContent>
			</Card>

			<Card>
				<CardContent className="p-4">
					<p className="text-sm">Pagaron</p>
					<p className="text-2xl font-bold text-green-600">{paid}</p>
				</CardContent>
			</Card>

			<Card>
				<CardContent className="p-4">
					<p className="text-sm">Deben</p>
					<p className="text-2xl font-bold text-red-600">{unpaid}</p>
				</CardContent>
			</Card>
		</div>
	)
}