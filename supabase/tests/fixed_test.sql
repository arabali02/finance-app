\set ON_ERROR_STOP on
set role authenticated;
select set_config('request.jwt.claim.sub', '66666666-6666-6666-6666-666666666666', false);
select seed_defaults();
insert into fixed_costs (store_id, category_id, name, amount)
  select s.id, c.id, 'Аренда KEMEL', 300000 from stores s, categories c where s.name = 'KEMEL' and c.name = 'Аренда и коммуналка';
do $$ begin
  begin
    insert into fixed_costs (category_id, name, amount) select id, 'x', 0 from categories limit 1;
    raise exception 'zero fixed cost accepted';
  exception when check_violation then null;
  end;
end $$;
select set_config('request.jwt.claim.sub', '77777777-7777-7777-7777-777777777777', false);
do $$ begin assert (select count(*) from fixed_costs) = 0, 'rls fixed_costs'; end $$;
select 'ALL FIXED TESTS PASSED';
