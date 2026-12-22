-- Stop new sales on the shared project, preserving returns, refunds and credits.
begin;
update exp1129.port_v1_config set opened=false,courtyards=false,trade=false,resonance=null where singleton;
delete from exp1129.port_v1_pilot;
commit;
