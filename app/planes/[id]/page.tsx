import { supabase } from "@/lib/supabaseClient";
import { revalidatePath } from "next/cache";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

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

type Plan = {
  id: string;
  name: string;
  billing_period: string;
  base_price: number;
  max_people: number | null;
  plan_activities: { activity_id: string }[];
};

async function updatePlan(formData: FormData) {
  "use server";

  const planId = String(formData.get("plan_id") || "").trim();
  const name = String(formData.get("name") || "").trim();
  const billingPeriod = String(formData.get("billing_period") || "").trim();
  const basePriceRaw = String(formData.get("base_price") || "").trim();
  const maxPeopleRaw = String(formData.get("max_people") || "").trim();
  const activityIds = formData.getAll("activity_ids") as string[];

  if (!planId) throw new Error("Plan inválido");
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

  const { error: planError } = await supabase
    .from("plans")
    .update({
      name,
      billing_period: billingPeriod,
      base_price: basePrice,
      price: basePrice,
      max_people: maxPeople,
    })
    .eq("id", planId);

  if (planError) throw new Error(planError.message);

  const { error: deleteError } = await supabase
    .from("plan_activities")
    .delete()
    .eq("plan_id", planId);

  if (deleteError) throw new Error(deleteError.message);

  if (activityIds.length > 0) {
    const rows = activityIds.map((activityId) => ({
      plan_id: planId,
      activity_id: activityId,
    }));
    const { error: linkError } = await supabase
      .from("plan_activities")
      .insert(rows);
    if (linkError) throw new Error(linkError.message);
  }

  revalidatePath("/planes");
  revalidatePath(`/planes/${planId}`);
}

export default async function PlanEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const { data: planData, error: planError } = await supabase
    .from("plans")
    .select(
      "id, name, billing_period, base_price, max_people, plan_activities:plan_activities (activity_id)"
    )
    .eq("id", id)
    .single();

  if (planError) throw new Error(planError.message);

  const { data: activitiesData, error: activitiesError } = await supabase
    .from("activities")
    .select("id, name, price")
    .order("name");

  if (activitiesError) throw new Error(activitiesError.message);

  const plan = planData as Plan;
  const activities = (activitiesData ?? []) as Activity[];
  const selectedIds = new Set(
    (plan.plan_activities ?? []).map((item) => item.activity_id)
  );

  return (
    <main className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/planes"
          aria-label="Volver a planes"
          className="flex h-9 w-9 items-center justify-center rounded-md border hover:bg-muted"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Editar plan</h1>
          <p className="text-sm text-muted-foreground">{plan.name}</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Datos del plan</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updatePlan} className="space-y-4">
            <input type="hidden" name="plan_id" value={plan.id} />

            <div>
              <label className="text-sm">Nombre</label>
              <Input name="name" defaultValue={plan.name} required />
            </div>

            <div>
              <label className="text-sm">Periodicidad</label>
              <select
                name="billing_period"
                className="w-full border px-2 py-2 rounded"
                defaultValue={plan.billing_period}
                required
              >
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
                defaultValue={plan.base_price}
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
                defaultValue={plan.max_people ?? ""}
              />
            </div>

            <div>
              <label className="text-sm">Actividades incluidas</label>
              <select
                name="activity_ids"
                className="w-full border px-2 py-2 rounded h-32"
                multiple
                defaultValue={Array.from(selectedIds)}
              >
                {activities.map((activity) => (
                  <option key={activity.id} value={activity.id}>
                    {activity.name} — ${" "}
                    {new Intl.NumberFormat("es-AR").format(activity.price)}
                  </option>
                ))}
              </select>
            </div>

            <Button type="submit">Guardar cambios</Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
