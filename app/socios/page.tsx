import { supabase } from "@/lib/supabaseClient";
import { revalidatePath } from "next/cache";
import SociosClient from "./socios-client";

const BUSINESS_ID = "11111111-1111-1111-1111-111111111111";

export type Socio = {
  id: string;
  name: string;
  dni: string;
  phone: string | null;
  created_at: string;
  payment_status: "al_dia" | "debe";
  last_payment_date: string | null;
};

type Plan = {
  id: string;
  name: string;
  base_price: number | null;
  price: number | null;
  billing_period: string;
  max_people: number | null;
};

type Activity = {
  id: string;
  name: string;
  price: number;
};

function getCurrentMonth() {
  return new Date().toISOString().slice(0, 7);
}

async function createSocio(formData: FormData) {
  "use server";

  const name = String(formData.get("name") || "").trim();
  const dni = String(formData.get("dni") || "").trim();
  const phoneRaw = String(formData.get("phone") || "").trim();
  const planIds = formData.getAll("plan_ids") as string[];
  const activityIds = formData.getAll("activity_ids") as string[];

  if (!name) throw new Error("Nombre requerido");
  if (!dni) throw new Error("DNI requerido");
  if (planIds.length === 0) throw new Error("Debe seleccionar un plan");

  const { data: client, error: clientError } = await supabase
    .from("clients")
    .insert({
      business_id: BUSINESS_ID,
      name,
      dni,
      phone: phoneRaw || null,
    })
    .select("id")
    .single();

  if (clientError) throw new Error(clientError.message);

  const planRows = planIds.map((planId) => ({
    client_id: client.id,
    plan_id: planId,
    active: true,
  }));

  const { error: plansError } = await supabase
    .from("client_plans")
    .insert(planRows);

  if (plansError) throw new Error(plansError.message);

  if (activityIds.length > 0) {
    const activityRows = activityIds.map((activityId) => ({
      client_id: client.id,
      activity_id: activityId,
    }));

    const { error: activitiesError } = await supabase
      .from("client_activities")
      .insert(activityRows);

    if (activitiesError) throw new Error(activitiesError.message);
  }

  revalidatePath("/socios");
}

export default async function SociosPage({
  searchParams,
}: {
  searchParams?: Promise<{ month?: string }>;
}) {
  const monthParam = searchParams ? (await searchParams).month : undefined;
  const month = monthParam || getCurrentMonth();

  const { data: statusData, error: statusError } = await supabase.rpc(
    "get_clients_with_status",
    {
      p_business_id: BUSINESS_ID,
      p_month: month,
    }
  );

  if (statusError) {
    throw new Error(statusError.message);
  }

  const statusRows =
    (statusData as {
      id: string;
      name: string;
      dni: string;
      payment_status: "al_dia" | "debe";
      last_payment_date: string | null;
    }[]) ?? [];

  const clientIds = statusRows.map((row) => row.id);
  const { data: detailsData, error: detailsError } = await supabase
    .from("clients")
    .select("id, phone, created_at")
    .in("id", clientIds);

  if (detailsError) {
    throw new Error(detailsError.message);
  }

  const detailsById = new Map(
    (detailsData ?? []).map((row) => [row.id, row])
  );

  const socios: Socio[] = statusRows.map((row) => {
    const details = detailsById.get(row.id);
    return {
      ...row,
      phone: details?.phone ?? null,
      created_at: details?.created_at ?? new Date().toISOString(),
    };
  });

  const { data: plansData, error: plansError } = await supabase
    .from("plans")
    .select("id, name, base_price, price, billing_period, max_people")
    .eq("business_id", BUSINESS_ID)
    .order("name");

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

  return (
    <SociosClient
      socios={socios}
      plans={(plansData ?? []) as Plan[]}
      activities={(activitiesData ?? []) as Activity[]}
      onCreateSocio={createSocio}
    />
  );
}
