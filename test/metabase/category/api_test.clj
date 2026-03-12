(ns metabase.category.api-test
  "Tests for /api/category endpoints."
  (:import
   (java.text Normalizer Normalizer$Form))
  (:require
   [clojure.test :refer :all]
   [metabase.test :as mt]
   [next.jdbc :as jdbc]
   [toucan2.connection :as t2.conn]
   [toucan2.core :as t2]))

(defn- ensure-category-tables!
  []
  (t2.conn/do-with-connection
   :default
   (fn [conn]
     (doseq [statement
             ["CREATE TABLE IF NOT EXISTS category_donvi_hanhchinh (
                 id INTEGER AUTO_INCREMENT PRIMARY KEY,
                 MA_TINH_THANH_BNV VARCHAR(255) NOT NULL,
                 TEN_TINH_THANH VARCHAR(255) NOT NULL,
                 MA_TINH_THANH_TMS VARCHAR(255) NOT NULL,
                 MA_QUAN_HUYEN_TMS VARCHAR(255) NOT NULL,
                 TEN_QUAN_HUYEN_TMS VARCHAR(255) NOT NULL,
                 MA_PHUONG_XA VARCHAR(255) NOT NULL,
                 TEN_PHUONG_XA VARCHAR(255) NOT NULL
               )"
              "CREATE TABLE IF NOT EXISTS category_donvi (
                 id INTEGER AUTO_INCREMENT PRIMARY KEY,
                 MA_DONVI VARCHAR(255) NOT NULL,
                 TEN_DONVI VARCHAR(255) NOT NULL,
                 MA_DONVI_CHA VARCHAR(255),
                 LEVEL_NAME VARCHAR(255) NOT NULL
               )"
              "CREATE TABLE IF NOT EXISTS category_tongiao (
                 id INTEGER AUTO_INCREMENT PRIMARY KEY,
                 code VARCHAR(255) NOT NULL,
                 name VARCHAR(255) NOT NULL,
                 status VARCHAR(32) NOT NULL
               )"]]
       (jdbc/execute! conn [statement])))))

(use-fixtures
  :once
  (fn [f]
    (ensure-category-tables!)
    (f)))

(defn- delete-rows!
  [table ids]
  (doseq [id ids]
    (t2/delete! table :id id)))

(deftest administrative-unit-list-pagination-and-query-test
  (let [suffix (str (random-uuid))
        ids    (atom [])]
    (try
      (swap! ids conj (:id (t2/insert-returning-instance!
                            :category_donvi_hanhchinh
                            {:MA_TINH_THANH_BNV  (str "BNV-A-" suffix)
                             :TEN_TINH_THANH     (str "Alpha " suffix)
                             :MA_TINH_THANH_TMS  "TMS-01"
                             :MA_QUAN_HUYEN_TMS  "QH-01"
                             :TEN_QUAN_HUYEN_TMS "District 01"
                             :MA_PHUONG_XA       "PX-01"
                             :TEN_PHUONG_XA      "Ward 01"})))
      (swap! ids conj (:id (t2/insert-returning-instance!
                            :category_donvi_hanhchinh
                            {:MA_TINH_THANH_BNV  (str "BNV-B-" suffix)
                             :TEN_TINH_THANH     (str "Beta " suffix)
                             :MA_TINH_THANH_TMS  "TMS-02"
                             :MA_QUAN_HUYEN_TMS  "QH-02"
                             :TEN_QUAN_HUYEN_TMS "District 02"
                             :MA_PHUONG_XA       "PX-02"
                             :TEN_PHUONG_XA      "Ward 02"})))
      (swap! ids conj (:id (t2/insert-returning-instance!
                            :category_donvi_hanhchinh
                            {:MA_TINH_THANH_BNV  (str "BNV-C-" suffix)
                             :TEN_TINH_THANH     (str "Gamma " suffix)
                             :MA_TINH_THANH_TMS  "TMS-03"
                             :MA_QUAN_HUYEN_TMS  "QH-03"
                             :TEN_QUAN_HUYEN_TMS "District 03"
                             :MA_PHUONG_XA       "PX-03"
                             :TEN_PHUONG_XA      "Ward 03"})))

      (testing "GET /api/category/administrative-unit returns paginated response"
        (let [{:keys [data total limit offset]}
              (mt/user-http-request :crowberto :get 200 "category/administrative-unit"
                                    :query suffix
                                    :limit 2
                                    :offset 0)]
          (is (= 3 total))
          (is (= 2 limit))
          (is (= 0 offset))
          (is (= 2 (count data)))
          (is (every? #(not (contains? % :MA_QUAN_HUYEN_TMS)) data))
          (is (every? #(not (contains? % :TEN_QUAN_HUYEN_TMS)) data))))

      (testing "GET /api/category/administrative-unit supports query filtering"
        (let [{:keys [data total limit offset]}
              (mt/user-http-request :crowberto :get 200 "category/administrative-unit"
                                    :query (str "Beta " suffix)
                                    :limit 25
                                    :offset 0)]
          (is (= 1 total))
          (is (= 25 limit))
          (is (= 0 offset))
          (is (= 1 (count data)))
          (is (= (str "Beta " suffix) (:TEN_TINH_THANH (first data))))
          (is (not (contains? (first data) :MA_QUAN_HUYEN_TMS)))
          (is (not (contains? (first data) :TEN_QUAN_HUYEN_TMS)))))

      (testing "GET /api/category/administrative-unit handles Unicode normalization when filtering"
        (let [record-name "Tỉnh Bắc Ninh"
              _ (swap! ids conj (:id (t2/insert-returning-instance!
                                      :category_donvi_hanhchinh
                                      {:MA_TINH_THANH_BNV  (str "BNV-VN-" suffix)
                                       :TEN_TINH_THANH     record-name
                                       :MA_TINH_THANH_TMS  "TMS-VN"
                                       :MA_QUAN_HUYEN_TMS  "QH-VN"
                                       :TEN_QUAN_HUYEN_TMS "District VN"
                                       :MA_PHUONG_XA       "PX-VN"
                                       :TEN_PHUONG_XA      "Ward VN"})))
              query-nfd (Normalizer/normalize "Bắc Ninh" Normalizer$Form/NFD)
              {:keys [data total]}
              (mt/user-http-request :crowberto :get 200 "category/administrative-unit"
                                    :query query-nfd
                                    :limit 25
                                    :offset 0)]
          (is (= 1 total))
          (is (= 1 (count data)))
          (is (= record-name (:TEN_TINH_THANH (first data))))))
      (finally
        (delete-rows! :category_donvi_hanhchinh @ids)))))

(deftest tree-unit-list-pagination-and-query-test
  (let [suffix (str (random-uuid))
        ids    (atom [])]
    (try
      (swap! ids conj (:id (t2/insert-returning-instance!
                            :category_donvi
                            {:MA_DONVI     (str "DV-A-" suffix)
                             :TEN_DONVI    (str "Root " suffix)
                             :MA_DONVI_CHA nil
                             :LEVEL_NAME   "level-1"})))
      (swap! ids conj (:id (t2/insert-returning-instance!
                            :category_donvi
                            {:MA_DONVI     (str "DV-B-" suffix)
                             :TEN_DONVI    (str "Child " suffix)
                             :MA_DONVI_CHA (str "DV-A-" suffix)
                             :LEVEL_NAME   "level-2"})))

      (testing "GET /api/category/tree-unit returns paginated response"
        (let [{:keys [data total limit offset]}
              (mt/user-http-request :crowberto :get 200 "category/tree-unit"
                                    :query suffix
                                    :limit 1
                                    :offset 0)]
          (is (= 2 total))
          (is (= 1 limit))
          (is (= 0 offset))
          (is (= 1 (count data)))))

      (testing "GET /api/category/tree-unit supports query filtering"
        (let [{:keys [data total]}
              (mt/user-http-request :crowberto :get 200 "category/tree-unit"
                                    :query (str "Child " suffix)
                                    :limit 25
                                    :offset 0)]
          (is (= 1 total))
          (is (= 1 (count data)))
          (is (= (str "Child " suffix) (:TEN_DONVI (first data))))))
      (finally
        (delete-rows! :category_donvi @ids)))))

(deftest ethnicity-list-pagination-and-query-test
  (let [suffix (str (random-uuid))
        ids    (atom [])]
    (try
      (swap! ids conj (:id (t2/insert-returning-instance!
                            :category_tongiao
                            {:code   (str "ETH-A-" suffix)
                             :name   (str "Ethnicity A " suffix)
                             :status "active"})))
      (swap! ids conj (:id (t2/insert-returning-instance!
                            :category_tongiao
                            {:code   (str "ETH-B-" suffix)
                             :name   (str "Ethnicity B " suffix)
                             :status "inactive"})))

      (testing "GET /api/category/ethnicity returns paginated response"
        (let [{:keys [data total limit offset]}
              (mt/user-http-request :crowberto :get 200 "category/ethnicity"
                                    :query suffix
                                    :limit 1
                                    :offset 1)]
          (is (= 2 total))
          (is (= 1 limit))
          (is (= 1 offset))
          (is (= 1 (count data)))))

      (testing "GET /api/category/ethnicity supports query filtering"
        (let [{:keys [data total]}
              (mt/user-http-request :crowberto :get 200 "category/ethnicity"
                                    :query (str "Ethnicity B " suffix)
                                    :limit 25
                                    :offset 0)]
          (is (= 1 total))
          (is (= 1 (count data)))
          (is (= (str "Ethnicity B " suffix) (:name (first data))))))
      (finally
        (delete-rows! :category_tongiao @ids)))))