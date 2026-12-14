{{- define "judge.labels" -}}
app.kubernetes.io/part-of: judge
app.kubernetes.io/managed-by: {{ .Release.Service }}
helm.sh/chart: {{ .Chart.Name }}-{{ .Chart.Version }}
{{- end -}}

{{- define "judge.image" -}}
{{ .root.Values.image.registry }}/judge-{{ .name }}:{{ .root.Values.image.tag }}
{{- end -}}
