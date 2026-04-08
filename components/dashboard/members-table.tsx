// components/dashboard/members-table.tsx
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'

export function MembersTable({ members }: any) {
	return (
		<div>
			<h2 className="text-lg font-semibold mb-4">Alumnos</h2>

			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Nombre</TableHead>
						<TableHead>Teléfono</TableHead>
						<TableHead>Estado</TableHead>
					</TableRow>
				</TableHeader>

				<TableBody>
					{members.map((m: any) => {
						const paid = m.payments?.length > 0

						return (
							<TableRow key={m.id}>
								<TableCell>{m.name}</TableCell>
								<TableCell>{m.phone}</TableCell>
								<TableCell>
									<Badge variant={paid ? 'default' : 'destructive'}>
										{paid ? 'Pagó' : 'Debe'}
									</Badge>
								</TableCell>
							</TableRow>
						)
					})}
				</TableBody>
			</Table>
		</div>
	)
}