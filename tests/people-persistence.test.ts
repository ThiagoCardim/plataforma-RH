import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { createSharedFixture, foundationSql, legacySnapshot } from "./support/database";

const sql = readFileSync(resolve(process.cwd(), "supabase/review/people-persistence-stage-01.sql"), "utf8");
const org = "10000000-0000-4000-8000-000000000001";
const other = "10000000-0000-4000-8000-000000000002";
const hr = "20000000-0000-4000-8000-000000000003";
const professional = "20000000-0000-4000-8000-000000000001";

describe("People persistence — isolated database", () => {
  it("starts empty, preserves shared objects and restricts registry access", async () => {
    const db = await createSharedFixture();
    try {
      await db.exec(foundationSql);
      const before = await legacySnapshot(db);
      await db.exec(sql);
      expect(await legacySnapshot(db)).toEqual(before);
      for (const table of ["person_records", "person_contracts", "registry_settings"]) {
        const rows = await db.query(`select * from youcon_people.${table}`);
        expect(rows.rows).toHaveLength(0);
      }
      await db.query("insert into youcon_people.organizations(id,name,slug) values ($1,'Fixture A','fixture-a'),($2,'Fixture B','fixture-b')", [org, other]);
      for (const [i, user, role] of [[1, hr, "hr"], [2, professional, "professional"]] as const) {
        const membership = `30000000-0000-4000-8000-${String(i).padStart(12,"0")}`;
        await db.query("insert into youcon_people.profiles(user_id) values($1)", [user]);
        await db.query("insert into youcon_people.memberships(id,organization_id,user_id,contract_type) values($1,$2,$3,'clt')", [membership,org,user]);
        await db.query("insert into youcon_people.membership_roles values($1,$2,$3)", [membership,user,role]);
      }
      await db.exec(`select set_config('request.jwt.claim.sub','${hr}',false); set role authenticated`);
      await db.query("insert into youcon_people.person_records(organization_id,id,code,full_name,personal) values($1,'person-1','YC-1','Pessoa Fictícia',jsonb_build_object('cpf','12345678901'))", [org]);
      expect((await db.query("select id from youcon_people.person_records")).rows).toEqual([{id:"person-1"}]);
      await expect(db.query("insert into youcon_people.person_records(organization_id,id,code,full_name) values($1,'other','YC-2','Pessoa Fictícia')",[other])).rejects.toThrow(/row-level security/);
      await expect(db.query("insert into youcon_people.person_records(organization_id,id,code,full_name,personal) values($1,'duplicate','YC-3','Pessoa Fictícia',jsonb_build_object('cpf','123.456.789-01'))",[org])).rejects.toThrow(/duplicate key/);
      await db.query("insert into youcon_people.person_contracts(organization_id,id,person_id,contract_type,start_date,end_date,department,position) values($1,'c1','person-1','clt','2026-01-01','2026-06-30','Teste','Teste')",[org]);
      await expect(db.query("insert into youcon_people.person_contracts(organization_id,id,person_id,contract_type,start_date,department) values($1,'c2','person-1','pj','2026-06-01','Teste')",[org])).rejects.toThrow(/sobrepostos/);
      await db.query("insert into youcon_people.person_contracts(organization_id,id,person_id,contract_type,start_date,department) values($1,'c3','person-1','pj','2026-07-01','Teste')",[org]);
      await expect(db.exec("delete from youcon_people.person_records")).rejects.toThrow(/permission denied/);
      await db.exec(`reset role; select set_config('request.jwt.claim.sub','${professional}',false); set role authenticated`);
      expect((await db.query("select id from youcon_people.person_records")).rows).toHaveLength(0);
      await expect(db.query("insert into youcon_people.person_records(organization_id,id,code,full_name) values($1,'blocked','YC-4','Pessoa Fictícia')",[org])).rejects.toThrow(/row-level security/);
      await db.exec("reset role; select set_config('request.jwt.claim.sub','',false); set role anon");
      await expect(db.exec("select * from youcon_people.person_records")).rejects.toThrow(/permission denied/);
    } finally {
      await db.close();
    }
  });
});
