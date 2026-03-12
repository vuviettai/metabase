(ns metabase.category.api
  "/api/category endpoints"
  (:import
   (java.text Normalizer Normalizer$Form))
  (:require
   [clojure.string :as str]
   [metabase.api.common :as api]
   [metabase.api.macros :as api.macros]
   [metabase.request.core :as request]
   [metabase.util.malli.schema :as ms]
   [toucan2.core :as t2]))

(def ^:private AdministrativeUnit
  [:map
   [:id ms/PositiveInt]
   [:MA_TINH_THANH_BNV ms/NonBlankString]
   [:TEN_TINH_THANH ms/NonBlankString]
   [:MA_TINH_THANH_TMS ms/NonBlankString]
   [:MA_PHUONG_XA ms/NonBlankString]
   [:TEN_PHUONG_XA ms/NonBlankString]])

(def ^:private TreeUnit
  [:map
   [:id ms/PositiveInt]
   [:MA_DONVI ms/NonBlankString]
   [:TEN_DONVI ms/NonBlankString]
   [:MA_DONVI_CHA [:maybe ms/NonBlankString]]
   [:LEVEL_NAME ms/NonBlankString]])

(def ^:private Ethnicity
  [:map
   [:id ms/PositiveInt]
   [:code ms/NonBlankString]
   [:name ms/NonBlankString]
   [:status [:enum "active" "inactive"]]])

(def ^:private AdministrativeUnitPayload
  [:map
   [:MA_TINH_THANH_BNV ms/NonBlankString]
   [:TEN_TINH_THANH ms/NonBlankString]
   [:MA_TINH_THANH_TMS {:optional true} [:maybe :string]]
   [:MA_QUAN_HUYEN_TMS {:optional true} [:maybe :string]]
   [:TEN_QUAN_HUYEN_TMS {:optional true} [:maybe :string]]
   [:MA_PHUONG_XA ms/NonBlankString]
   [:TEN_PHUONG_XA ms/NonBlankString]])

(defn- normalize-administrative-unit-payload
  [body]
  (-> body
      (assoc :MA_TINH_THANH_TMS (or (:MA_TINH_THANH_TMS body) ""))
      (assoc :MA_QUAN_HUYEN_TMS (or (:MA_QUAN_HUYEN_TMS body) ""))
      (assoc :TEN_QUAN_HUYEN_TMS (or (:TEN_QUAN_HUYEN_TMS body) ""))))

(def ^:private TreeUnitPayload
  [:map
   [:MA_DONVI ms/NonBlankString]
   [:TEN_DONVI ms/NonBlankString]
   [:MA_DONVI_CHA {:optional true} [:maybe ms/NonBlankString]]
   [:LEVEL_NAME ms/NonBlankString]])

(def ^:private EthnicityPayload
  [:map
   [:code ms/NonBlankString]
   [:name ms/NonBlankString]
   [:status [:enum "active" "inactive"]]])

(defn- normalize-query
  [query]
  (some-> query
          str
          (Normalizer/normalize Normalizer$Form/NFC)
          str/trim
          str/lower-case
          not-empty))

(defn- normalize-row-value
  [value]
  (-> value
      str
      (Normalizer/normalize Normalizer$Form/NFC)
      str/lower-case))

(defn- row-matches-query?
  [query row searchable-keys]
  (if (str/blank? query)
    true
    (let [normalized-query (normalize-query query)]
      (if (nil? normalized-query)
        true
        (some (fn [key]
                (-> (get row key "")
                    normalize-row-value
                    (str/includes? normalized-query)))
              searchable-keys)))))

(defn- ->snake-key
  [k]
  (-> k name str/lower-case keyword))

(defn- snake-case-row
  [row]
  (into {}
        (map (fn [[k value]] [(->snake-key k) value]))
        row))

(defn- paged-response
  [rows]
  (let [total (count rows)
        limit (let [requested-limit (request/limit)]
                (if (and (int? requested-limit) (pos? requested-limit))
                  requested-limit
                  total))
        offset (let [requested-offset (request/offset)]
                 (if (and (int? requested-offset) (not (neg? requested-offset)))
                   requested-offset
                   0))]
    {:data   (->> rows
                  (drop offset)
                  (take limit)
                  vec)
     :total  total
     :limit  limit
     :offset offset}))

(defn- sanitize-administrative-unit
  [row]
  (-> row
      snake-case-row
      (dissoc :ma_quan_huyen_tms :ten_quan_huyen_tms)))

(defn- select-administrative-units
  [query]
  (->> (t2/select :category_donvi_hanhchinh {:order-by [[:MA_TINH_THANH_BNV :asc]
                                                        [:MA_PHUONG_XA :asc]]})
       (map sanitize-administrative-unit)
       (filter #(row-matches-query? query % [:ma_tinh_thanh_bnv
                                             :ten_tinh_thanh
                                             :ma_tinh_thanh_tms
                                             :ma_phuong_xa
                                             :ten_phuong_xa]))))

(defn- select-tree-units
  [query]
  (->> (t2/select :category_donvi {:order-by [[:MA_DONVI :asc]]})
       (map snake-case-row)
       (filter #(row-matches-query? query % [:ma_donvi
                                             :ten_donvi
                                             :ma_donvi_cha
                                             :level_name]))))

(defn- select-ethnicities
  [query]
  (->> (t2/select :category_tongiao {:order-by [[:code :asc]]})
       (map snake-case-row)
       (filter #(row-matches-query? query % [:code :name :status]))))

#_{:clj-kondo/ignore [:metabase/validate-defendpoint-has-response-schema]}
(api.macros/defendpoint :get "/administrative-unit"
  [_route-params
   {:keys [query]} :- [:map
                       [:query {:optional true} [:maybe :string]]]]
  (api/check-superuser)
  (-> (select-administrative-units query)
      paged-response))

#_{:clj-kondo/ignore [:metabase/validate-defendpoint-has-response-schema]}
(api.macros/defendpoint :post "/administrative-unit"
  [_route-params
   _query-params
   body :- AdministrativeUnitPayload]
  (api/check-superuser)
  (let [{id :id} (t2/insert-returning-instance! :category_donvi_hanhchinh
                                                (normalize-administrative-unit-payload body))]
    (-> (api/check-404 (t2/select-one :category_donvi_hanhchinh :id id))
        sanitize-administrative-unit)))

#_{:clj-kondo/ignore [:metabase/validate-defendpoint-has-response-schema]}
(api.macros/defendpoint :put "/administrative-unit/:id"
  [{:keys [id]} :- [:map [:id ms/PositiveInt]]
   _query-params
   body :- AdministrativeUnitPayload]
  (api/check-superuser)
  (api/check-404 (t2/select-one :category_donvi_hanhchinh :id id))
  (t2/update! :category_donvi_hanhchinh id (normalize-administrative-unit-payload body))
  (-> (api/check-404 (t2/select-one :category_donvi_hanhchinh :id id))
      sanitize-administrative-unit))

(api.macros/defendpoint :delete "/administrative-unit/:id"
  [{:keys [id]} :- [:map [:id ms/PositiveInt]]]
  (api/check-superuser)
  (api/check-404 (t2/select-one :category_donvi_hanhchinh :id id))
  (t2/delete! :category_donvi_hanhchinh :id id)
  api/generic-204-no-content)

#_{:clj-kondo/ignore [:metabase/validate-defendpoint-has-response-schema]}
(api.macros/defendpoint :get "/tree-unit"
  [_route-params
   {:keys [query]} :- [:map
                       [:query {:optional true} [:maybe :string]]]]
  (api/check-superuser)
  (-> (select-tree-units query)
      paged-response))

#_{:clj-kondo/ignore [:metabase/validate-defendpoint-has-response-schema]}
(api.macros/defendpoint :post "/tree-unit"
  [_route-params
   _query-params
   body :- TreeUnitPayload]
  (api/check-superuser)
  (let [{id :id} (t2/insert-returning-instance! :category_donvi body)]
    (snake-case-row (api/check-404 (t2/select-one :category_donvi :id id)))))

#_{:clj-kondo/ignore [:metabase/validate-defendpoint-has-response-schema]}
(api.macros/defendpoint :put "/tree-unit/:id"
  [{:keys [id]} :- [:map [:id ms/PositiveInt]]
   _query-params
   body :- TreeUnitPayload]
  (api/check-superuser)
  (api/check-404 (t2/select-one :category_donvi :id id))
  (t2/update! :category_donvi id body)
  (snake-case-row (api/check-404 (t2/select-one :category_donvi :id id))))

(api.macros/defendpoint :delete "/tree-unit/:id"
  [{:keys [id]} :- [:map [:id ms/PositiveInt]]]
  (api/check-superuser)
  (api/check-404 (t2/select-one :category_donvi :id id))
  (t2/delete! :category_donvi :id id)
  api/generic-204-no-content)

#_{:clj-kondo/ignore [:metabase/validate-defendpoint-has-response-schema]}
(api.macros/defendpoint :get "/ethnicity"
  [_route-params
   {:keys [query]} :- [:map
                       [:query {:optional true} [:maybe :string]]]]
  (api/check-superuser)
  (-> (select-ethnicities query)
      paged-response))

#_{:clj-kondo/ignore [:metabase/validate-defendpoint-has-response-schema]}
(api.macros/defendpoint :post "/ethnicity"
  [_route-params
   _query-params
   body :- EthnicityPayload]
  (api/check-superuser)
  (let [{id :id} (t2/insert-returning-instance! :category_tongiao body)]
    (snake-case-row (api/check-404 (t2/select-one :category_tongiao :id id)))))

#_{:clj-kondo/ignore [:metabase/validate-defendpoint-has-response-schema]}
(api.macros/defendpoint :put "/ethnicity/:id"
  [{:keys [id]} :- [:map [:id ms/PositiveInt]]
   _query-params
   body :- EthnicityPayload]
  (api/check-superuser)
  (api/check-404 (t2/select-one :category_tongiao :id id))
  (t2/update! :category_tongiao id body)
  (snake-case-row (api/check-404 (t2/select-one :category_tongiao :id id))))

(api.macros/defendpoint :delete "/ethnicity/:id"
  [{:keys [id]} :- [:map [:id ms/PositiveInt]]]
  (api/check-superuser)
  (api/check-404 (t2/select-one :category_tongiao :id id))
  (t2/delete! :category_tongiao :id id)
  api/generic-204-no-content)

(def ^{:arglists '([request respond raise])} routes
  "`/api/category` routes."
  (api.macros/ns-handler *ns*))
