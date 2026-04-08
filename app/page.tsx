import { supabase } from '@/lib/supabaseClient'
import { MembersTable } from '@/components/dashboard/members-table'
import { Stats } from '@/components/dashboard/stats'

export default async function Home() {
  const { data: members } = await supabase
    .from('members')
    .select(`
      id,
      name,
      phone,
      payments(period)
    `)

  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <aside className="w-64 border-r p-4">
        <h2 className="text-xl font-bold">GymControl</h2>
        <nav className="mt-6 space-y-2">
          <p className="text-sm">Dashboard</p>
          <p className="text-sm">Alumnos</p>
        </nav>
      </aside>

      {/* Main */}
      <main className="flex-1 p-6 space-y-6">
        <Stats members={members || []} />
        <MembersTable members={members || []} />
      </main>
    </div>
  )
}