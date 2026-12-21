import assert from "node:assert/strict";
import { test } from "node:test";
import { gymBreadcrumbTrail } from "../src/lib/site";
import { gym, place } from "./fixtures";

const alexandria = { ...place, id: "alex", slug: "alexandria-va", city: "Alexandria" };
const dc = { ...place, id: "dc", slug: "washington-dc", city: "Washington", state: "DC" };

test("gym breadcrumbs insert the state hub for multi-city states and leave DC on the city page", () => {
  const vaGym = { ...gym, name: "Test gym", slug: "test-gym", city: "Arlington", state: "VA" };
  assert.deepEqual(gymBreadcrumbTrail(vaGym, place, [place]), [
    { name: "Gyms", path: "/gyms" },
    { name: "Arlington, VA", path: "/gyms/va/arlington" },
    { name: "Test gym", path: "/gym/test-gym" },
  ]);
  assert.deepEqual(gymBreadcrumbTrail(vaGym, place, [place, alexandria]), [
    { name: "Gyms", path: "/gyms" },
    { name: "Virginia", path: "/gyms/va" },
    { name: "Arlington, VA", path: "/gyms/va/arlington" },
    { name: "Test gym", path: "/gym/test-gym" },
  ]);
  const dcGym = { ...gym, name: "DC Gym", slug: "dc-gym", city: "Washington", state: "DC", place_slug: "washington-dc" };
  const dcTrail = gymBreadcrumbTrail(dcGym, dc, [dc]);
  assert.deepEqual(dcTrail, [
    { name: "Gyms", path: "/gyms" },
    { name: "Washington, DC", path: "/gyms/dc/washington" },
    { name: "DC Gym", path: "/gym/dc-gym" },
  ]);
  assert.ok(!dcTrail.some((crumb) => crumb.path === "/gyms/dc"));
});
