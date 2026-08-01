SELECT 'CREATE DATABASE minha_agenda_test_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'minha_agenda_test_db')\gexec
