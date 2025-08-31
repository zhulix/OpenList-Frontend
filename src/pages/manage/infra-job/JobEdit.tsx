import { Component } from "solid-js"
import { useNavigate } from "@solidjs/router"
import JobForm from "./JobForm"

const JobEdit: Component = () => {
  const navigate = useNavigate()

  const handleSuccess = () => {
    navigate("/@manage/infra-job")
  }

  return <JobForm mode="edit" onSuccess={handleSuccess} />
}

export default JobEdit
