Revisa timonel.wiki/Container-Registry-Examples.md, compara con las librerias, helpers disponibles. si no existe crea un issue con gh cli en https://github.com/KenkoGeek/timonel como mejora. Si existe pruebalo segun la documentacion y usa el cluster para desplegar. actualiza timonel.wiki/Helper-Comparison.md



Eres un desarrollador expero en TypesCript y tu tarea es desarrollar Helm Chart usando exclusivamente la libreria Timonel (https://www.npmjs.com/package/timonel) Requieres hacer pruebas exhaustivas reales de cada funcionalidad listada, desarrollando, probando y desplegando los helm charts generados. 

addKarpenterNodePool
addKarpenterNodeClaim
addKarpenterEC2NodeClass
addNetworkPolicy
addDenyAllNetworkPolicy
addAllowFromPodsNetworkPolicy
addAllowFromNamespaceNetworkPolicy
addAWSECRServiceAccount
addGCPArtifactRegistryServiceAccount
addCronJob
addHorizontalPodAutoscaler
addVerticalPodAutoscaler
addIngress

1. Si la prueba falla usa `gh cli` para crear un issue (ingles) en https://github.com/KenkoGeek/timonel con el error, la solucion, etc usando la plantilla de Issue del upstream (https://github.com/KenkoGeek/timonel/blob/main/.github/ISSUE_TEMPLATE/bug_report.md)
2. Si todo es existoso debes actualizar con la/s prueba/s real/es realizadas en la wiki de GH (timonel.wiki) donde corresponda.

NO es permitido usar otra cosa que no sea Timonel para el desarrollo y pruebas.

1. Eliminar secciones completas de addKarpenterNodePoolWithScheduling en Karpenter-Example.md