import { supabase } from "@/lib/supabaseClient";
import { revalidatePath } from "next/cache";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

const BUSINESS_ID = "11111111-1111-1111-1111-111111111111";

const PERIOD_OPTIONS = [
  { value: "mensual", label: "Mensual" },
  { value: "quincenal", label: "Quincenal" },
  { value: "semanal", label: "Semanal" },
  { value: "diario", label: "Por día" },
];

type Activity = {
  id: string;
  name: string;
  price: number;
};

type PlanActivity = {
  activity: Activity | null;
};

type Plan = {
  id: string;
  name: string;
  billing_period: string;
  base_price: number;
  max_people: number | null;
  plan_activities: PlanActivity[];
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-AR").format(value);
}

async function createPlan(formData: FormData) {
  "use server";

  const name = String(formData.get("name") || "").trim();
  const billingPeriod = String(formData.get("billing_period") || "").trim();
  const basePriceRaw = String(formData.get("base_price") || "").trim();
  const maxPeopleRaw = String(formData.get("max_people") || "").trim();
  const activityIds = formData.getAll("activity_ids") as string[];

  if (!name) throw new Error("Nombre requerido");
  if (!billingPeriod) throw new Error("Periodicidad requerida");

  const basePrice = Number(basePriceRaw);
  if (!basePrice || Number.isNaN(basePrice) || basePrice <= 0) {
    throw new Error("Precio base inválido");
  }

  const maxPeople = maxPeopleRaw ? Number(maxPeopleRaw) : null;
  if (maxPeopleRaw && (Number.isNaN(maxPeople) || maxPeople <= 1)) {
    throw new Error("Cupo familiar inválido");
  }

  const { data: plan, error: planError } = await supabase
    .from("plans")
    .insert({
      business_id: BUSINESS_ID,
      name,
      billing_period: billingPeriod,
      base_price: basePrice,
      price: basePrice,
      max_people: maxPeople,
    })
    .select("id")
    .single();

  if (planError) throw new Error(planError.message);

  if (activityIds.length > 0) {
    const rows = activityIds.map((activityId) => ({
      plan_id: plan.id,
      activity_id: activityId,
    }));
    const { error: linkError } = await supabase
      .from("plan_activities")
      .insert(rows);
    if (linkError) throw new Error(linkError.message);
  }

  revalidatePath("/planes");
}

async function createActivity(formData: FormData) {
  "use server";

  const name = String(formData.get("activity_name") || "").trim();
  const priceRaw = String(formData.get("activity_price") || "").trim();
  const price = Number(priceRaw);

  if (!name) throw new Error("Nombre requerido");
  if (!price || Number.isNaN(price) || price <= 0) {
    throw new Error("Precio inválido");
  }

  const { error } = await supabase.from("activities").insert({
    business_id: BUSINESS_ID,
    name,
    price,
  });

  if (error) throw new Error(error.message);

  revalidatePath("/planes");
}

export default async function PlansPage() {
  const { data: plansData, error: plansError } = await supabase
    .from("plans")
    .select(
      "id, name, billing_period, base_price, max_people, plan_activities:plan_activities (activity:activities (id, name, price))"
    )
    .eq("business_id", BUSINESS_ID)
    .order("name", { ascending: true });

  if (plansError) {
    throw new Error(plansError.message);
  }

  const { data: activitiesData, error: activitiesError } = await supabase
    .from("activities")
    .select("id, name, price")
    .eq("business_id", BUSINESS_ID)
    .order("name");

  if (activitiesError) {
    throw new Error(activitiesError.message);
  }

  const plans = (plansData ?? []) as Plan[];
  const activities = (activitiesData ?? []) as Activity[];

  return (
    <main className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-6 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">Planes</h1>
          <p className="text-sm text-muted-foreground">
            Plan base + actividades (modelo A) con trazabilidad de costos.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Crear plan</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={createPlan} className="space-y-4">
              <div>
                <label className="text-sm">Nombre</label>
                <Input name="name" placeholder="Mensual Base" required />
              </div>

              <div>
                <label className="text-sm">Periodicidad</label>
                <select
                  name="billing_period"
                  className="w-full border px-2 py-2 rounded"
                  defaultValue=""
                  required
                >
                  <option value="" disabled>
                    Seleccionar...
                  </option>
                  {PERIOD_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm">Precio base</label>
                <Input
                  name="base_price"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="10000"
                  required
                />
              </div>

              <div>
                <label className="text-sm">Plan familiar (opcional)</label>
                <Input
                  name="max_people"
                  type="number"
                  min="2"
                  step="1"
                  placeholder="3"
                />
              </div>

              <div>
                <label className="text-sm">Actividades incluidas</label>
                <select
                  name="activity_ids"
                  className="w-full border px-2 py-2 rounded h-32"
                  multiple
                >
                  {activities.map((activity) => (
                    <option key={activity.id} value={activity.id}>
                      {activity.name} — ${formatCurrency(activity.price)}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground mt-1">
                  Podés seleccionar varias actividades.
                </p>
              </div>

              <Button type="submit">Guardar plan</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Crear actividad</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={createActivity} className="space-y-4">
              <div>
                <label className="text-sm">Nombre</label>
                <Input name="activity_name" placeholder="Pilates" required />
              </div>
              <div>
                <label className="text-sm">Precio</label>
                <Input
                  name="activity_price"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="3000"
                  required
                />
              </div>
              <Button type="submit">Guardar actividad</Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Listado de planes</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Plan</TableHead>
                <TableHead>Periodicidad</TableHead>
                <TableHead>Actividades</TableHead>
                <TableHead>Total</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {plans.map((plan) => {
                const activitiesList = plan.plan_activities
                  .map((pa) => pa.activity)
                  .filter(Boolean) as Activity[];
                const activitiesTotal = activitiesList.reduce(
                  (sum, activity) => sum + Number(activity.price),
                  0
                );
                const total = Number(plan.base_price) + activitiesTotal;
                const periodLabel =
                  PERIOD_OPTIONS.find(
                    (option) => option.value === plan.billing_period
                  )?.label ?? plan.billing_period;

                return (
                  <TableRow key={plan.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {plan.name}
                        {plan.max_people && (
                          <Badge variant="secondary">
                            Familiar x{plan.max_people}
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Base ${formatCurrency(Number(plan.base_price))}
                      </div>
                    </TableCell>
                    <TableCell>{periodLabel}</TableCell>
                    <TableCell>
                      {activitiesList.length === 0
                        ? "Sin actividades"
                        : activitiesList
                            .map((activity) => activity.name)
                            .join(", ")}
                    </TableCell>
                    <TableCell className="font-semibold">
                      ${formatCurrency(total)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="secondary" size="sm">
                        <Link href={`/planes/${plan.id}`}>Editar</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Listado de actividades</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Actividad</TableHead>
                <TableHead>Precio</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activities.map((activity) => (
                <TableRow key={activity.id}>
                  <TableCell className="font-medium">
                    {activity.name}
                  </TableCell>
                  <TableCell>${formatCurrency(activity.price)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </main>
  );
}
