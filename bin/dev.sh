#/bin/bash
MB_EDITION=oss \
MB_LOAD_SAMPLE_DATA=false \
MB_DB_CONNECTION_URI="jdbc:postgresql://localhost:5432/metabase_db?user=mb_user&password=mb_password" \
clojure -M:run:dev