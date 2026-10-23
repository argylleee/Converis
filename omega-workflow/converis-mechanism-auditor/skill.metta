; Converis Mechanism Gap Auditor custom MeTTa skills for SingularityNET Omega

(skill converis-audit-link "Evaluate a mechanism link in AtomSpace with NAL truth value" (from_node to_node freq conf))
(skill converis-complete "Finish Converis biomedical mechanism audit and unload workflow" (investigation_id))

(= (converis-audit-link $from $to $freq $conf)
   (metta (strings-concat ("(|- ((--> " $from " " $to ") (stv " $freq " " $conf ")))"))))

(= (converis-complete $inv_id)
   (progn (workflow-unload-instructions)
          (send (strings-concat ("Converis investigation complete: " $inv_id)))))
